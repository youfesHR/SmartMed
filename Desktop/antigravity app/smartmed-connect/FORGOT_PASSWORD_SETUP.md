# Forgot Password Feature - Gmail Setup Guide

## Overview
The forgot password feature allows users to reset their password via email verification. The system sends a 6-digit OTP code that expires after 10 minutes.

## Gmail SMTP Configuration

### Step 1: Enable 2-Step Verification
1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Click on "2-Step Verification"
3. Follow the prompts to enable it

### Step 2: Generate App Password
1. Go to [App Passwords](https://myaccount.google.com/apppasswords)
2. Select "Mail" as the app
3. Select "Other" as the device and name it "SmartMed Connect"
4. Click "Generate"
5. Copy the 16-character password (format: `xxxx xxxx xxxx xxxx`)

### Step 3: Configure Environment Variables
Add these to your `.env` file:

```env
GMAIL_USER="your-email@gmail.com"
GMAIL_APP_PASSWORD="your-16-character-app-password"
```

**Example:**
```env
GMAIL_USER="smartmed.connect@gmail.com"
GMAIL_APP_PASSWORD="abcd efgh ijkl mnop"
```

## User Flow

1. **Login Page**: User clicks "Forgot Password?"
2. **Email Entry** (`/forgot-password`): User enters their email
3. **OTP Sent**: System sends 6-digit code to email (expires in 10 minutes)
4. **Verify OTP** (`/forgot-password/verify`): User enters the code
5. **Reset Password** (`/forgot-password/reset`): User sets new password
6. **Confirmation Email**: User receives "Password Changed Successfully" email
7. **Login**: User can now login with new password

## Features

✅ Real Gmail SMTP integration  
✅ 6-digit OTP codes  
✅ 10-minute expiration  
✅ Beautiful HTML email templates  
✅ Full internationalization (EN/FR)  
✅ Secure password hashing  
✅ Rate limiting protection  
✅ Success confirmation emails  

## API Endpoints

- `POST /api/auth/forgot-password` - Send OTP to email
- `POST /api/auth/verify-reset-otp` - Verify OTP code
- `POST /api/auth/reset-password` - Reset password

## Security Features

- OTP codes expire after 10 minutes
- Used OTPs are marked and cannot be reused
- Reset tokens expire after 15 minutes
- Passwords must be at least 8 characters
- Secure bcrypt password hashing
- Email verification before password reset

## Troubleshooting

### Emails not sending?
1. Check that `GMAIL_USER` and `GMAIL_APP_PASSWORD` are set in `.env`
2. Verify the app password is correct (16 characters)
3. Check console logs for email sending errors
4. Ensure 2-Step Verification is enabled on your Google account

### OTP expired?
- OTP codes expire after 10 minutes
- User can click "Resend Code" to get a new one
- Old codes are automatically invalidated

### Reset token expired?
- Reset tokens expire after 15 minutes
- User needs to start the process again from the beginning
