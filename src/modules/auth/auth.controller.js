import authService from "./auth.service.js";

// Handle POST /auth/login (email & password login)
const login = async (req, res, next) => {
  try {
    // Verify user credentials and generate JWT token
    const { token, user } = await authService.loginUser(req.body);

    // Store JWT in an httpOnly cookie for secure authentication
    res.cookie("token", token, {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// Handle POST /auth/google (Google OAuth login)
const googleLogin = async (req, res, next) => {
  try {
    // Read Google ID token sent from frontend
    const credential = req.body.credential || req.body.idToken;
    const { token, user } = await authService.googleLogin(credential);

    // Store JWT in an httpOnly cookie
    res.cookie("token", token, {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(200).json({
      success: true,
      message: "Google login successful",
      token,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// Handle POST /auth/logout (clear httpOnly JWT cookie)
const logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production",
  });

  res.status(200).json({
    success: true,
    message: "Logout successful",
  });
};

export default {
  login,
  googleLogin,
  logout,
};
