// Delivery requires a session prepared by Shopier's own product page.
export function shopierCheckoutUrl(value){
 try{const url=new URL(value);if(url.protocol!=='https:'||!['shopier.com','www.shopier.com'].includes(url.hostname)||url.port||url.username||url.password||url.search||url.hash||!/^\/(?:[a-zA-Z0-9_-]+\/)?\d{1,24}$/.test(url.pathname))return null;return url.href;}catch{return null;}
}
