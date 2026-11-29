function respond(body, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    json: () => Promise.resolve(body),
  });
}

function tmdbMock(calls = []) {
  return (input) => {
    const url = new URL(String(input));
    calls.push(url.pathname + url.search);
    const path = url.pathname.replace('/3', '');
    let m;
    if ((m = path.match(/^\/search\/(movie|tv)$/))) {
      const q = url.searchParams.get('query');
      const base = m[1] === 'movie' ? 1000 : 5000;
      return respond({ results: [{ id: base + (q.length % 97), title: q, name: q, release_date: '2019-05-05', first_air_date: '2018-01-01' }] });
    }
    if ((m = path.match(/^\/movie\/(\d+)$/))) {
      return respond({
        id: +m[1], runtime: 118, release_date: '2019-05-05', poster_path: '/film.jpg',
        genres: [{ name: 'Fantascienza' }, { name: 'Dramma' }],
        'watch/providers': { results: { IT: { flatrate: [{ provider_name: 'Netflix' }] } } },
      });
    }
    if ((m = path.match(/^\/tv\/(\d+)$/))) {
      return respond({
        id: +m[1], name: 'Serie', first_air_date: '2018-01-01', poster_path: '/serie.jpg', in_production: false,
        number_of_seasons: 2, seasons: [{ season_number: 1, episode_count: 8 }, { season_number: 2, episode_count: 10 }],
        episode_run_time: [45], genres: [{ name: 'Sci-Fi & Fantasy' }], networks: [{ name: 'HBO' }],
        'watch/providers': { results: { IT: { flatrate: [{ provider_name: 'Amazon Prime Video' }] } } },
      });
    }
    return respond({}, 404);
  };
}

module.exports = { tmdbMock, respond };
