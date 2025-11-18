import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Menu,
  MenuItem,
  Box,
} from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";
import { getUserInfo } from "../api";

const getInitials = (name) => {
  if (!name) return "?";
  const parts = name.trim().split(" ");
  const first = parts[0]?.[0]?.toUpperCase() || "";
  const last = parts[1]?.[0]?.toUpperCase() || "";
  return first + last;
};

const Topbar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [anchorEl, setAnchorEl] = useState(null);
  const [userName, setUserName] = useState("");
  const open = Boolean(anchorEl);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await getUserInfo();
        setUserName(user.accountName || ""); 
      } catch (err) {
        console.error("Failed to fetch user info in Topbar:", err);
      }
    };
    fetchUser();
  }, []);

  // Generate abbreviation
  const initials = getInitials(userName); 

  const handleMenuOpen = (event) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };
  const handleProfile = () => navigate("/profile");

  const getTitle = (pathname) => {
    switch (pathname) {
      case "/chat":
        return "Chat";
      case "/program-list":
        return "Program List";
      case "/favorite-program":
        return "Favorite Program";
      case "/progress-check":
        return "Progress Check";
      case "/profile":
        return "Profile";
      case "/profile/edit":
        return "Edit Profile";
      case "/sadmin/manage-user":
        return "Manage User";
      case "/cadmin/upload-program":
        return "Upload Program";
      case "/cadmin/upload-course":
        return "Upload Course";
      default:
        return "IAA";
    }
  };

  return (
    <AppBar
      position="static"
      sx={{
        backgroundColor: "#ffffff",
        color: "#111827",
        boxShadow: "none",
      }}
    >
      <Toolbar className="font-bold text-lg flex justify-between">
        <Typography variant="h6" fontWeight="bold">
          {getTitle(location.pathname)}
        </Typography>

        <Box>
          <IconButton onClick={handleMenuOpen} size="small" sx={{ ml: 2 }}>
            <div className="w-8 h-8 rounded-full bg-gray-300 text-white flex items-center justify-center font-bold text-sm">
              {initials}
            </div>
          </IconButton>

          <Menu
            anchorEl={anchorEl}
            open={open}
            onClose={handleMenuClose}
            PaperProps={{
              elevation: 4,
              sx: {
                mt: 1.5,
                overflow: "visible",
                filter: "drop-shadow(0px 2px 8px rgba(0,0,0,0.15))",
              },
            }}
            transformOrigin={{ horizontal: "right", vertical: "top" }}
            anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
          >
            <MenuItem onClick={handleProfile} sx={{ color: "#717681", fontSize: "0.75rem" }}>
              <PersonIcon sx={{ fontSize: 16, mr: 1 }} />
              Profile
            </MenuItem>
            <MenuItem onClick={handleLogout} sx={{ color: "#717681", fontSize: "0.75rem" }}>
              <PowerSettingsNewIcon sx={{ fontSize: 16, mr: 1 }} />
              Logout
            </MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Topbar;
