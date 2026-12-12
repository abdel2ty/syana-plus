// Photos are only links (for example Cloudinary). These helpers check a link and ask Cloudinary for a lighter copy.
export const okUrl = (u: string) => /^https:\/\/\S+$/i.test(u.trim());
export const cld = (u: string, w = 900) => /^https:\/\/res\.cloudinary\.com\//.test(u) ? u.replace(/\/upload\/(v\d+\/)/, `/upload/f_auto,q_auto,w_${w}/$1`) : u;
