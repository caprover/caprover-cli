const { test } = require('node:test')
const assert = require('node:assert/strict')
const CliHelper = require('../built/utils/CliHelper').default
const StorageHelper = require('../built/utils/StorageHelper').default
const HttpClient = require('../built/api/HttpClient').default

function fixture(t, handler) {
    const profile = {
        name: 'test',
        baseUrl: 'https://test.invalid',
        authToken: 'old'
    }
    const writes = []
    t.mock.method(StorageHelper, 'get', () => ({
        findMachine: () => ({ ...profile }),
        saveMachine: (machine) => writes.push(machine.authToken)
    }))
    const requests = t.mock.method(
        HttpClient.prototype,
        'fetchInternal',
        handler
    )
    const connect = (password) =>
        CliHelper.get().ensureAuthentication(undefined, password, 'test')
    return { connect, requests, writes }
}

test('valid token is reused without sending a password', async (t) => {
    const { connect, requests, writes } = fixture(t, async () => ({
        status: 100,
        data: {}
    }))
    assert.equal((await connect()).authToken, 'old')
    assert.equal(requests.mock.callCount(), 1)
    assert.deepEqual(writes, [])
})

test('invalid token does not trigger a default password login', async (t) => {
    const { connect, requests, writes } = fixture(t, async () => ({
        status: 1106
    }))
    assert.equal((await connect()).authToken, '')
    assert.equal(requests.mock.callCount(), 1)
    assert.deepEqual(writes, [])
})

test('explicit login replaces the token only on success', async (t) => {
    const { connect, writes } = fixture(t, async (method, path, body) => {
        if (method === 'GET') return { status: 1106 }
        assert.equal(path, '/login')
        return body.password === 'supplied'
            ? { status: 100, data: { token: 'fresh' } }
            : { status: 1105 }
    })
    await assert.rejects(connect('incorrect'), { captainStatus: 1105 })
    assert.deepEqual(writes, [])
    assert.equal((await connect('supplied')).authToken, 'fresh')
    assert.deepEqual(writes, ['fresh'])
})

test('network failure propagates without logging in or changing credentials', async (t) => {
    const { connect, requests, writes } = fixture(t, async () => {
        throw Error('ECONNRESET')
    })
    await assert.rejects(connect('supplied'), /ECONNRESET/)
    assert.equal(requests.mock.callCount(), 1)
    assert.deepEqual(writes, [])
})
