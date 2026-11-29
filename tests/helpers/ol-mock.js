const { respond } = require('./tmdb-mock');

function olMock(calls = []) {
  return (input) => {
    const url = new URL(String(input));
    calls.push(url.pathname + url.search);
    if (url.hostname === 'openlibrary.org' && url.pathname === '/search.json') {
      const title = url.searchParams.get('title') || '';
      return respond({
        docs: [{
          key: '/works/OL1W', title, author_name: ['Umberto Eco'], first_publish_year: 1980,
          number_of_pages_median: 503, cover_i: 4242, subject: ['Historical fiction', 'Mystery fiction', 'Monks'],
        }],
      });
    }
    return respond({}, 404);
  };
}

module.exports = { olMock };
