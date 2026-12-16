import qrcode from 'qrcode-generator';

export const reviewLink = 'https://search.google.com/local/writereview?placeid=ChIJz2orXfa95zsRjPz6_t9tjzQ';
const code = qrcode(0, 'M');
code.addData(reviewLink);
code.make();
export const reviewImage = code.createDataURL(6, 24);
