from memory.RedisMemory import ShortMemory

sm = ShortMemory(session_id="001")

history = sm.get_history()
print(history)
<<<<<<< HEAD
sm.clear_history()
=======
#sm.clear_history()
>>>>>>> 2a82b8ab (add entire memory)
print("Cleared short history for:001")
history = sm.get_history()
print(history)