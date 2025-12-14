# EmailJS Configuration Guide

## Your EmailJS Setup

**Service ID:** `SmartMed`

## Step 1: Create Email Templates in EmailJS

### Template 1: Password Reset OTP

1. Go to https://dashboard.emailjs.com/admin/templates
2. Click "Create New Template"
3. **Template Name:** Password Reset OTP
4. **Copy the Template ID** (you'll need this for `.env`)

**Subject:**
```
You have requested a password change
```

**Content:**
```
Hi {{user_name}},

We received a request to reset the password for your SmartMed Connect account. To proceed, please use the verification code below:

{{otp_code}}

This code will expire in 10 minutes.

If you didn't request this password reset, please ignore this email or let us know immediately. Your account remains secure.

Best regards,
SmartMed Connect Team
```

**Template Variables Used:**
- `{{user_name}}` - User's first name
- `{{otp_code}}` - 6-digit verification code
- `{{to_email}}` - Recipient email (auto-filled by EmailJS)

---

### Template 2: Password Changed Confirmation

1. Create another template
2. **Template Name:** Password Changed
3. **Copy the Template ID**

**Subject:**
```
Your password has been changed
```

**Content:**
```
Hi {{user_name}},

This email confirms that the password for your SmartMed Connect account ({{to_email}}) was successfully changed.

If you made this change, no further action is needed.

If you did not request this change, please reset your password immediately or contact our support team.

For security, this notification was sent to all account email addresses.

Thanks,
The SmartMed Connect Team
```

**Template Variables Used:**
- `{{user_name}}` - User's first name
- `{{to_email}}` - User's email address

---

## Step 2: Get Your API Keys

1. Go to https://dashboard.emailjs.com/admin/account
2. Find your **Public Key**
3. Find your **Private Key**

---

## Step 3: Configure `.env` File

Add these to your `.env` file:

```env
# EmailJS Configuration
EMAILJS_SERVICE_ID="SmartMed"
EMAILJS_TEMPLATE_ID_RESET="template_XXXXX"
EMAILJS_TEMPLATE_ID_CONFIRM="template_YYYYY"
EMAILJS_PUBLIC_KEY="your_public_key"
EMAILJS_PRIVATE_KEY="your_private_key"
```

**Replace:**
- `template_XXXXX` with your Password Reset template ID
- `template_YYYYY` with your Password Changed template ID
- `your_public_key` with your EmailJS public key
- `your_private_key` with your EmailJS private key

---

## Step 4: Restart Dev Server

```bash
npm run dev
```

---

## Step 5: Test!

1. Go to login page
2. Click "Forgot Password?"
3. Enter your email
4. Check your inbox for the OTP code!

---

## Troubleshooting

### Email not received?
- Check spam/junk folder
- Verify template IDs are correct in `.env`
- Check EmailJS dashboard for error logs
- Make sure service is connected and active

### Template variables not showing?
- Ensure variable names match exactly: `{{user_name}}`, `{{otp_code}}`, `{{to_email}}`
- Variables are case-sensitive

### Rate limit reached?
- Free tier: 200 emails/month
- Check usage in EmailJS dashboard
- Upgrade plan if needed

---

## Quick Reference

**Template Variables:**

| Variable | Description | Used In |
|----------|-------------|---------|
| `{{user_name}}` | User's first name | Both templates |
| `{{to_email}}` | Recipient email | Both templates |
| `{{otp_code}}` | 6-digit code | Reset template only |
| `{{subject}}` | Email subject | Auto-filled |

**Service ID:** `SmartMed`

**Free Tier:** 200 emails/month
