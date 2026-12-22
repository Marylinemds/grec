/* Petit serveur local pour essayer l'application : node tests/serve.js  →  http://localhost:8642 */
'use strict';
var http = require('http'), fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..');
var types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.md': 'text/plain', '.mp3': 'audio/mpeg' };
http.createServer(function (req, res) {
  var p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  var file = path.join(root, path.normalize(p));
  if (file.indexOf(root) !== 0) { res.writeHead(403); return res.end(); }
  fs.readFile(file, function (err, data) {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': (types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8' });
    res.end(data);
  });
}).listen(8642, function () { console.log('http://localhost:8642'); });
