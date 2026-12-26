export const config = { runtime: 'edge' };

export default async function handler(request) {
  const url = new URL(request.url);
  const action = url.searchParams.get('action') || 'decode';
  const results = { ts: Date.now() };

  let scHeaders, scHost, rawJwt;
  try {
    const invResp = await fetch('http://localhost:9001/2018-06-01/runtime/invocation/next', {
      signal: AbortSignal.timeout(5000)
    });
    const invBody = await invResp.text();
    let parsed = JSON.parse(invBody);
    let inner = typeof parsed.body === 'string' ? JSON.parse(parsed.body) : parsed;
    scHeaders = JSON.parse(inner.headers['x-vercel-sc-headers']);
    scHost = inner.headers['x-vercel-sc-host'];
    rawJwt = scHeaders.Authorization.replace('Bearer ', '');
    results.scHost = scHost;
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Failed to get SC JWT: ' + e.message }), {
      status: 500, headers: { 'Content-Type': 'application/json' }
    });
  }

  if (action === 'decode' || action === 'all') {
    try {
      const parts = rawJwt.split('.');
      const header = JSON.parse(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      results.jwt = { header, payload, signature_len: parts[2] ? parts[2].length : 0 };
    } catch (e) {
      results.jwt = { error: e.message };
    }
  }

  if (action === 'scope_test' || action === 'all') {
    const testKeys = [
      'hunter3-scope-test-own',
      '/',
      '/about',
      '/index',
      '/_next/data/build-id/index.json',
      '__rsc__/',
      '__rsc__/about',
    ];
    results.write_tests = {};
    for (const key of testKeys) {
      try {
        const wr = await fetch('https://' + scHost + '/v1/suspense-cache/' + encodeURIComponent(key), {
          method: 'POST',
          headers: {
            'Authorization': scHeaders.Authorization,
            'Content-Type': 'application/octet-stream',
            'x-vercel-cache-item-name': key,
            'x-vercel-cache-tags': '_N_T_hunter3-scope-test',
            'x-vercel-sc-runtime-cache': '1',
          },
          body: 'HUNTER3_SCOPE_TEST_' + key + '_' + Date.now(),
          signal: AbortSignal.timeout(5000)
        });
        const wrHeaders = {};
        wr.headers.forEach(function(v, k) { wrHeaders[k] = v; });
        results.write_tests[key] = { status: wr.status, headers: wrHeaders };
      } catch (e) {
        results.write_tests[key] = { error: e.message };
      }
    }
    results.read_tests = {};
    for (const key of testKeys) {
      try {
        const rd = await fetch('https://' + scHost + '/v1/suspense-cache/' + encodeURIComponent(key), {
          headers: {
            'Authorization': scHeaders.Authorization,
            'x-vercel-sc-runtime-cache': '1',
          },
          signal: AbortSignal.timeout(5000)
        });
        const rdHeaders = {};
        rd.headers.forEach(function(v, k) { rdHeaders[k] = v; });
        const body = await rd.text();
        results.read_tests[key] = { status: rd.status, headers: rdHeaders, body: body.slice(0, 500) };
      } catch (e) {
        results.read_tests[key] = { error: e.message };
      }
    }
  }

  if (action === 'cross_read' || action === 'all') {
    const foreignKeys = [
      'page-data-/index',
      'page-data-/about',
      '__next_data__/index',
      'rsc-/index.rsc',
      '_next/data/abc123/index.json',
      '_next/data/latest/index.json',
    ];
    results.cross_read = {};
    for (const key of foreignKeys) {
      try {
        const rd = await fetch('https://' + scHost + '/v1/suspense-cache/' + encodeURIComponent(key), {
          headers: {
            'Authorization': scHeaders.Authorization,
            'x-vercel-sc-runtime-cache': '1',
          },
          signal: AbortSignal.timeout(5000)
        });
        const rdHeaders = {};
        rd.headers.forEach(function(v, k) { rdHeaders[k] = v; });
        const body = await rd.text();
        results.cross_read[key] = { status: rd.status, headers: rdHeaders, body_len: body.length, body_preview: body.slice(0, 300) };
      } catch (e) {
        results.cross_read[key] = { error: e.message };
      }
    }
  }

  if (action === 'tag_scope' || action === 'all') {
    try {
      await fetch('https://' + scHost + '/v1/suspense-cache/hunter3-tag-test', {
        method: 'POST',
        headers: {
          'Authorization': scHeaders.Authorization,
          'Content-Type': 'application/octet-stream',
          'x-vercel-cache-item-name': 'hunter3-tag-test',
          'x-vercel-cache-tags': '_N_T_hunter3-tag-A,_N_T_hunter3-tag-B',
          'x-vercel-sc-runtime-cache': '1',
        },
        body: 'TAG_SCOPE_TEST_' + Date.now(),
        signal: AbortSignal.timeout(5000)
      });
    } catch (e) {}

    var tagTests = [
      '_N_T_/',
      '_N_T_layout',
      '_N_T_page',
      '_N_T_hunter3-tag-A',
      '_N_T_/,_N_T_layout,_N_T_page',
    ];
    results.tag_invalidation = {};
    for (const tags of tagTests) {
      try {
        const inv = await fetch('https://' + scHost + '/v1/suspense-cache/revalidate?tags=' + encodeURIComponent(tags), {
          method: 'POST',
          headers: { 'Authorization': scHeaders.Authorization },
          signal: AbortSignal.timeout(5000)
        });
        const invHeaders = {};
        inv.headers.forEach(function(v, k) { invHeaders[k] = v; });
        const body = await inv.text();
        results.tag_invalidation[tags] = { status: inv.status, headers: invHeaders, body: body.slice(0, 500) };
      } catch (e) {
        results.tag_invalidation[tags] = { error: e.message };
      }
    }
    try {
      const checkRd = await fetch('https://' + scHost + '/v1/suspense-cache/hunter3-tag-test', {
        headers: {
          'Authorization': scHeaders.Authorization,
          'x-vercel-sc-runtime-cache': '1',
        },
        signal: AbortSignal.timeout(5000)
      });
      const checkHeaders = {};
      checkRd.headers.forEach(function(v, k) { checkHeaders[k] = v; });
      results.tag_check_after = { status: checkRd.status, headers: checkHeaders, body: (await checkRd.text()).slice(0, 500) };
    } catch (e) {
      results.tag_check_after = { error: e.message };
    }
  }

  if (action === 'header_test' || action === 'all') {
    var headerTests = [
      { 'x-vercel-sc-deployment-id': 'dpl_fake123' },
      { 'x-vercel-sc-project-id': 'prj_fake123' },
      { 'x-vercel-deployment-id': 'dpl_fake123' },
      { 'x-forwarded-host': 'other-project.vercel.app' },
    ];
    results.header_override = {};
    for (const extraHeaders of headerTests) {
      const headerName = Object.keys(extraHeaders)[0];
      try {
        const rd = await fetch('https://' + scHost + '/v1/suspense-cache/hunter3-scope-test-own', {
          headers: Object.assign({
            'Authorization': scHeaders.Authorization,
            'x-vercel-sc-runtime-cache': '1',
          }, extraHeaders),
          signal: AbortSignal.timeout(5000)
        });
        const rdHeaders = {};
        rd.headers.forEach(function(v, k) { rdHeaders[k] = v; });
        const body = await rd.text();
        results.header_override[headerName] = { status: rd.status, body_preview: body.slice(0, 200), resp_headers: rdHeaders };
      } catch (e) {
        results.header_override[headerName] = { error: e.message };
      }
    }
  }

  return new Response(JSON.stringify(results, null, 2), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
// cross-tenant-test-1798314512
