// Business settings. Everything here is public, so never put a secret key in this file.
export const CONFIG={
 repo:'annish322/gta-skyline-ahead', // enquiries open as issues here until an email is set
 email:'',    // a business inbox; once set, enquiry buttons open an email instead of a public issue
 inquiries:'https://formspree.io/f/mvkryvej', // where "Inquire about this project" and the Enterprise request form send: a form address (https://...) or a business email. Blank uses email above; with neither, the button stays off the live site
 // Payment links (for example Stripe Payment Links). Leave blank to keep the product free.
 // This site is static: a link here takes payment but cannot lock the page. See README, "Charging for products".
 checkout:{report:'',data:'',sponsor:''}
};
