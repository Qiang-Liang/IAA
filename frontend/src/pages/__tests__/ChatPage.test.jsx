// src/pages/__tests__/ChatPage.test.jsx
import React from 'react';
import { render, screen, fireEvent, waitFor, act, waitForElementToBeRemoved } from '@testing-library/react';
import ChatPage from '../ChatPage';
import { BrowserRouter } from 'react-router-dom';
const renderWithRouter = (ui) => render(<BrowserRouter>{ui}</BrowserRouter>);

// ---- Explicitly mock all APIs that will be called in ChatPage ----
jest.mock('../../api', () => ({
  __esModule: true,
  getUserInfo: jest.fn(),
  checkChatStatus: jest.fn(),
  recallChatHistory: jest.fn(),
  streamChatMessage: jest.fn(),
}));
import * as api from '../../api';

// Avoiding react-markdown issues with ESM
jest.mock('../../components/MarkdownRenderer', () => ({
  __esModule: true,
  default: ({ content }) => <div data-testid="md">{content}</div>,
}));

// Turn several string blocks into ReadableStream-like reader
const makeReaderFromChunks = (chunks) => {
  const te = new (global.TextEncoder || require('util').TextEncoder)();
  let i = 0;
  return {
    async read() {
      if (i >= chunks.length) return { done: true, value: undefined };
      const value = te.encode(chunks[i++]);
      return { done: false, value };
    },
    releaseLock() {},
  };
};

beforeAll(() => {
  global.TextDecoder = global.TextDecoder || require('util').TextDecoder;
  global.TextEncoder = global.TextEncoder || require('util').TextEncoder;

  // There is no scrollTo in jsdom to avoid errors
  Object.defineProperty(window.HTMLElement.prototype, 'scrollTo', {
    value: jest.fn(),
    writable: true,
  });
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.useRealTimers();
});

describe('ChatPage – higher coverage', () => {
  test('renders prospective welcome and enables input when not recalling', async () => {
    api.getUserInfo.mockResolvedValue({
      user_id: 'u1',
      accountName: 'Tester',
      email: 't@t.com',
      userType: 'Prospective',
    });
    api.checkChatStatus.mockResolvedValue({ start_information: 'new' });

    renderWithRouter(<ChatPage />);

    // Prospective welcome (including program comparison, etc.)
    await screen.findByText(/Program comparison/i);

    const input = screen.getByRole('textbox');
    const sendBtn = screen.getByRole('button', { name: /send/i });
    expect(input).toBeEnabled();
    expect(sendBtn).toBeEnabled();
  });

  test('recall flow: shows prompt, continues history on Yes', async () => {
    api.getUserInfo.mockResolvedValue({
      user_id: 'u2',
      accountName: 'Tester',
      email: 't@t.com',
      userType: 'Enrolled',
    });
    api.checkChatStatus.mockResolvedValue({ start_information: 'recall' });
    api.recallChatHistory.mockResolvedValue({
      user_history: {
        conversation_id: 'conv-123',
        details: [{ user: 'hi', model: 'hello' }],
      },
    });

    renderWithRouter(<ChatPage />);

    await screen.findByText(/unfinished conversation/i);

    const input = screen.getByRole('textbox');
    const sendBtn = screen.getByRole('button', { name: /send/i });
    expect(input).toBeDisabled();
    expect(sendBtn).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /yes, continue/i }));

    // Render historical messages and unlock input
    await screen.findByText('hi');
    expect(screen.getByText('hello')).toBeInTheDocument();
    expect(input).toBeEnabled();
    expect(sendBtn).toBeEnabled();
  });

  test('streams assistant reply and finishes (dots disappear)', async () => {
    // Switch to the fake timer first, then render and click
    jest.useFakeTimers();
  
    api.getUserInfo.mockResolvedValue({
      user_id: 'u3',
      accountName: 'Tester',
      email: 't@t.com',
      userType: 'Prospective',
    });
    api.checkChatStatus.mockResolvedValue({ start_information: 'new' });
  
    // The first block is JSON (with the conversation_id), and the next two blocks are visible text.
    const convJson = JSON.stringify({ conversation_id: 'conv-xyz' });
    api.streamChatMessage.mockResolvedValue(
      makeReaderFromChunks([convJson, 'Hello', ' world'])
    );
  
    renderWithRouter(<ChatPage />);
  
    await screen.findByText(/Program comparison/i);
  
    const input = screen.getByRole('textbox');
    const sendBtn = screen.getByRole('button', { name: /send/i });
  
    fireEvent.change(input, { target: { value: 'hello' } });
    fireEvent.click(sendBtn);
  
    // User message appears
    await screen.findByText('hello');
  
    // Allow enough time to advance and clear all pending timers, then let React batch the process once more
    await act(async () => {
      jest.advanceTimersByTime(60_000);     // Significant advancement, covering 5ms per word timing
      jest.runOnlyPendingTimers();          // Run the rest
    });
  
    // More reliable content assertion: directly check whether the text of the Markdown container contains Hello world
    await waitFor(() => {
      const mds = screen.getAllByTestId('md');     // multiple exist
      const lastMd = mds[mds.length - 1];          // the streamed assistant reply
      expect(lastMd).toHaveTextContent(/Hello world/i);
    });
  
    // More robust “dots disappear” assertion: wait for the DOM node to be removed
    await waitForElementToBeRemoved(() => document.querySelector('.animate-dots'));
  
    expect(api.streamChatMessage).toHaveBeenCalledWith('hello', '');
  });

  test('shows error alert when stream fails', async () => {
    api.getUserInfo.mockResolvedValue({
      user_id: 'u4',
      accountName: 'Tester',
      email: 't@t.com',
      userType: 'Prospective',
    });
    api.checkChatStatus.mockResolvedValue({ start_information: 'new' });
    api.streamChatMessage.mockRejectedValue(new Error('boom'));

    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});

    renderWithRouter(<ChatPage />);
    await screen.findByText(/Program comparison/i);

    const input = screen.getByRole('textbox');
    const sendBtn = screen.getByRole('button', { name: /send/i });
    fireEvent.change(input, { target: { value: 'x' } });
    fireEvent.click(sendBtn);

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith('Failed to send message.')
    );
    alertSpy.mockRestore();
  });
});
