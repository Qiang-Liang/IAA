// src/components/__tests__/MarkdownRenderer.test.jsx

jest.mock('react-markdown', () => {
  const React = require('react');
  return ({ children }) => <div data-testid="rm-mock">{children}</div>;
});
jest.mock('remark-gfm', () => () => {});


import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import MarkdownRenderer from '../MarkdownRenderer';

describe('MarkdownRenderer (mocked react-markdown)', () => {
  test('renders raw markdown text (no parsing under mock)', () => {
    const md = '# Title\n\n- item1\n- item2\n\n[Example](https://example.com)';
    render(<MarkdownRenderer content={md} />);

    // Because it is mocked, it will not be parsed as h1/ul/a and will only appear as plain text
    expect(screen.getByTestId('rm-mock')).toHaveTextContent('Title');
    expect(screen.getByTestId('rm-mock')).toHaveTextContent('item1');
    expect(screen.getByTestId('rm-mock')).toHaveTextContent('item2');
    expect(screen.getByTestId('rm-mock')).toHaveTextContent('[Example](https://example.com)');
  });
});
