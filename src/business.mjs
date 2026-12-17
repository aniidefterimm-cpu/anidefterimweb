// Merchant supplied public identity. Missing registration details are never inferred.
export const business={name:'Anı Defterim',taxOffice:'Osmangazi',address:'Karapınar Mahallesi B151 No: 9, Yıldırım / Bursa',email:'aniidefterimm@gmail.com',phone:'0540 994 58 16'};
export const businessHtml=()=>'<p>Satıcı / veri sorumlusu: <strong>'+business.name+'</strong><br>Vergi dairesi: '+business.taxOffice+'<br>Adres: '+business.address+'<br>E-posta: <a href="mailto:'+business.email+'">'+business.email+'</a><br>Telefon: <a href="tel:+905409945816">'+business.phone+'</a></p>';
