'use strict';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MIN_PASSWORD_LENGTH = 8;
// bcrypt ignores everything past 72 bytes, so a longer password is not stronger.
const MAX_PASSWORD_BYTES = 72;

const passwordProblem = (password) => {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) return 'That password is too long';
  return null;
};

/**
 * What is wrong with a new account's details, or null. Shared by public sign-up
 * and the admin panel, so both accept exactly the same accounts.
 */
const accountProblem = ({ fullName, email, password, username = '' }) => {
  if (!fullName) return 'A name is required';
  if (fullName.length > MAX_NAME_LENGTH) return `The name must be at most ${MAX_NAME_LENGTH} characters`;
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) return 'Enter a valid email address';
  // Login accepts a username or an email, so a username shaped like somebody
  // else's email could get in the way of their sign-in.
  if (username.includes('@') || username.length > MAX_EMAIL_LENGTH) return 'That username is not allowed';
  return passwordProblem(password);
};

module.exports = { accountProblem, passwordProblem };
