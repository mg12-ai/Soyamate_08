// Change the admin password: replace ADMIN_HASH with the SHA-256 of "admin:<new password>".
// (In the browser console:  crypto.subtle.digest('SHA-256', new TextEncoder().encode('admin:NEWPASS')) )
// NOTE: this is a browser-only demo. For real use, move login and data to a server (see README).
const ADMIN_ID='admin';
const ADMIN_HASH='bf6b5bdb74c79ece9fc0ad0ac9fb0359f9555d4f35a83b2e6ec69ae99e09603d';
const DEMO_HINT=true; // set to false to hide the demo logins on the login screen
