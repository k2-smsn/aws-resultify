// Maps clean site paths to the objects in the site bucket. A game or event page path gets its prerendered HTML
// file, so each page has its own title and share tags. Any other path without a file extension is a route of the
// single page app and gets `index.html`. Paths with an extension, such as `/content/index.json`, pass unchanged.
var PAGE = /^\/(game|event)\/([A-Za-z0-9_-]+)\/?$/;
var HAS_EXTENSION = /\.[A-Za-z0-9]+$/;

function handler(event) {
  var request = event.request;
  var page = request.uri.match(PAGE);
  if (page) {
    request.uri = "/" + page[1] + "/" + page[2] + ".html";
  } else if (!HAS_EXTENSION.test(request.uri)) {
    request.uri = "/index.html";
  }
  return request;
}
