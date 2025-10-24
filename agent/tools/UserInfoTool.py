import os
import sys
from typing import Optional, Type
from langchain.tools import BaseTool
from pydantic import BaseModel, Field

# Import Redis memory for user profile retrieval
try:
    from memory.FallbackMemory import UserProfileMemory
    REDIS_AVAILABLE = True
except ImportError:
    REDIS_AVAILABLE = False
    print("[UserInfoTool] Warning: Redis memory not available")

# Global variable to store the user info retrieval function
_user_info_retriever = None


def set_user_info_retriever(retriever_func):
    """Set the function to retrieve user information from the database"""
    global _user_info_retriever
    _user_info_retriever = retriever_func

class UserInfoArgs(BaseModel):
    info_type: str = Field(
        ...,
        description="Type of user information to retrieve. Options: 'profile' (basic info), 'courses' (enrolled student courses), 'programs' (prospective student bookmarks), 'all' (everything)"
    )

class UserInfoTool(BaseTool):
    name: str = "get_user_info"
    args_schema: Type[BaseModel] = UserInfoArgs
    description: str = """Retrieve information about the current user from the database.

    Use this tool when you need to know:
    - Student's degree, program, enrollment year, or major (info_type='profile')
    - Courses the student has taken, passed, or is currently enrolled in (info_type='courses')
    - Programs the prospective student has bookmarked (info_type='programs')
    - All available user information (info_type='all')

    Examples:
    - "What courses am I taking?" -> get_user_info(info_type='courses')
    - "What's my major?" -> get_user_info(info_type='profile')
    - "Which programs did I bookmark?" -> get_user_info(info_type='programs')

    The tool will return structured information about the user based on their profile in the database."""

    user_id: Optional[str] = Field(default=None, exclude=True)

    def __init__(self, user_id: Optional[str] = None, **kwargs):
        super().__init__(**kwargs)
        self.user_id = user_id

    def _run(self, info_type: str) -> str:
        """Retrieve user information from Redis or database"""
        if not self.user_id:
            return "Error: No user ID provided"

        try:
            # First, try to get user info from Redis (long-term memory)
            user_info = None
            if REDIS_AVAILABLE:
                user_profile_mem = UserProfileMemory(user_id=self.user_id)

                # Check if profile has changed
                if user_profile_mem.is_stale():
                    print(f"[UserInfoTool] Redis need update for user {self.user_id}, fetching from DB")

                    if _user_info_retriever:
                        user_info = _user_info_retriever(self.user_id)
                    if user_info:
                        clean_user_info = {
                            k: v for k, v in user_info.items()
                            if k not in ["password", "_id"] and not isinstance(v, bytes)
                        }
                        user_profile_mem.store_user_info(clean_user_info)
                        user_profile_mem.clear_stale()
                        print(f"[UserInfoTool] Updated Redis cache for user {self.user_id}")
                else:
                    user_info = user_profile_mem.get_user_info()
                    if user_info:
                        print(f"[UserInfoTool] Retrieved user info from Redis for user {self.user_id}")

            # If not in Redis, get from database
            if not user_info and _user_info_retriever:
                print(f"[UserInfoTool] Fetching user info from DB for user {self.user_id}")
                user_info = _user_info_retriever(self.user_id)
                if REDIS_AVAILABLE and user_info:
                    clean_user_info = {
                        k: v for k, v in user_info.items()
                        if k not in ["password", "_id"] and not isinstance(v, bytes)
                    }
                    user_profile_mem.store_user_info(clean_user_info)
                    print(f"[UserInfoTool] Stored user info in Redis for user {self.user_id}")

            if not user_info:
                return "Error: User not found"

            user_type = user_info.get("userType", "")

            # Format response based on requested info type
            if info_type == "profile":
                if user_type == "Enrolled":
                    return f"""User Profile:
- User Type: Enrolled Student
- Degree: {user_info.get('degree', 'N/A')}
- Program: {user_info.get('program', 'N/A')}
- Enrollment Year: {user_info.get('enroll_year', 'N/A')}
- Major/Specialization: {user_info.get('specialization', 'N/A')}"""
                elif user_type == "Prospective":
                    return f"""User Profile:
- User Type: Prospective Student
- Academic Background: {user_info.get('academic_background', 'N/A')}
- Interests: {user_info.get('interest', 'N/A')}
- Career Aspirations: {user_info.get('career_aspirations', 'N/A')}"""
                else:
                    return f"User Type: {user_type}"

            elif info_type == "courses":
                if user_type == "Enrolled":
                    courses = user_info.get("courses", [])

                    passed = [c["code"] for c in courses if c.get("status") == "Taken" and c.get("grade") == "Pass"]
                    failed = [c["code"] for c in courses if c.get("status") == "Taken" and c.get("grade") == "Failed"]
                    enrolled = [c["code"] for c in courses if c.get("status") == "Enrolled"]

                    result = "Student Course Information:\n"
                    if passed:
                        result += f"- Passed Courses ({len(passed)}): {', '.join(passed)}\n"
                    if failed:
                        result += f"- Failed Courses ({len(failed)}): {', '.join(failed)}\n"
                    if enrolled:
                        result += f"- Currently Enrolled ({len(enrolled)}): {', '.join(enrolled)}\n"

                    if not passed and not failed and not enrolled:
                        result += "- No course history available"

                    return result
                else:
                    return "Course information is only available for enrolled students"

            elif info_type == "programs":
                if user_type == "Prospective":
                    bookmarks = user_info.get("favorite_program", [])
                    if bookmarks:
                        programs = [f"{p.get('Program Code', 'N/A')} - {p.get('Program Name', 'N/A')}" for p in bookmarks]
                        return f"Bookmarked Programs ({len(bookmarks)}):\n" + "\n".join(f"- {p}" for p in programs)
                    else:
                        return "No programs bookmarked yet"
                else:
                    return "Program bookmarks are only available for prospective students"

            elif info_type == "all":
                result = []

                # Basic info
                result.append(f"User Type: {user_type}")
                result.append(f"Account Name: {user_info.get('accountName', 'N/A')}")

                if user_type == "Enrolled":
                    result.append(f"\nAcademic Info:")
                    result.append(f"- Degree: {user_info.get('degree', 'N/A')}")
                    result.append(f"- Program: {user_info.get('program', 'N/A')}")
                    result.append(f"- Enrollment Year: {user_info.get('enroll_year', 'N/A')}")
                    result.append(f"- Major: {user_info.get('specialization', 'N/A')}")

                    courses = user_info.get("courses", [])
                    passed = [c["code"] for c in courses if c.get("status") == "Taken" and c.get("grade") == "Pass"]
                    if passed:
                        result.append(f"\nPassed Courses ({len(passed)}): {', '.join(passed)}")

                elif user_type == "Prospective":
                    result.append(f"\nBackground:")
                    result.append(f"- Academic Background: {user_info.get('academic_background', 'N/A')}")
                    result.append(f"- Interests: {user_info.get('interest', 'N/A')}")
                    result.append(f"- Career Goals: {user_info.get('career_aspirations', 'N/A')}")

                    bookmarks = user_info.get("favorite_program", [])
                    if bookmarks:
                        result.append(f"\nBookmarked Programs: {len(bookmarks)}")

                return "\n".join(result)

            else:
                return f"Unknown info_type: {info_type}. Use 'profile', 'courses', 'programs', or 'all'"

        except Exception as e:
            return f"Error retrieving user information: {str(e)}"

    async def _arun(self, info_type: str) -> str:
        return self._run(info_type)
