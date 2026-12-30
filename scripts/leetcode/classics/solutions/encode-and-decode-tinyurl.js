const urls = [];
const encode = (longUrl) => "http://tinyurl.com/" + (urls.push(longUrl) - 1);
const decode = (shortUrl) => urls[Number(shortUrl.split("/").pop())];
