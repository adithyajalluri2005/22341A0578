// src/logger.js
import axios from "axios";

const LOG_API_URL = "http://20.244.56.144/evaluation-service/logs";
const API_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiIyMjM0MWEwNTc4QGdtcml0LmVkdS5pbiIsImV4cCI6MTc1NzM5NTcwMCwiaWF0IjoxNzU3Mzk0ODAwLCJpc3MiOiJBZmZvcmQgTWVkaWNhbCBUZWNobm9sb2dpZXMgUHJpdmF0ZSBMaW1pdGVkIiwianRpIjoiZTcyOTJhZmMtMzhiNC00NTI2LWIyMGMtMWZjZTNjYTk0MDAxIiwibG9jYWxlIjoiZW4tSU4iLCJuYW1lIjoiaiBhZGl0aHlhIiwic3ViIjoiZTM5NDZhMDItMjc2Yi00YWY1LTljODMtOWI4ZmQ0ZWE4OWM4In0sImVtYWlsIjoiMjIzNDFhMDU3OEBnbXJpdC5lZHUuaW4iLCJuYW1lIjoiaiBhZGl0aHlhIiwicm9sbE5vIjoiMjIzNDFhMDU3OCIsImFjY2Vzc0NvZGUiOiJlZXRoTmUiLCJjbGllbnRJRCI6ImUzOTQ2YTAyLTI3NmItNGFmNS05YzgzLTliOGZkNGVhODljOCIsImNsaWVudFNlY3JldCI6IkNUVm14amFNQmVxbmZWblMifQ.SbiQrb84t7CQ6JbA4w4LKLtx_UVl-sRboQkHlZNsCLU"; // replace with your token or store in env

/**
 * Reusable log function
 * @param {"frontend"|"backend"} stack
 * @param {"debug"|"info"|"warn"|"error"|"fatal"} level
 * @param {"auth"|"config"|"middleware"|"utils"|"handler"} pkg
 * @param {string} message
 */
export async function Log(stack, level, pkg, message) {
  try {
    const payload = { stack, level, package: pkg, message };
    await axios.post(LOG_API_URL, payload, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_TOKEN}`,
      },
    });
    console.log("Log sent:", payload);
  } catch (err) {
    console.error("Failed to send log:", err.message || err);
  }
}
