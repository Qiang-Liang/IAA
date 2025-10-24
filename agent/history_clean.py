from memory.FallbackMemory import ShortMemory

sm = ShortMemory(session_id="")

history = sm.get_history()
print(history)
#sm.clear_history()
print("Cleared short history for:001")
history = sm.get_history()
print(history)