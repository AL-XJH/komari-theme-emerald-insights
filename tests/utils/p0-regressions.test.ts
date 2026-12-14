import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- This repository uses Node's test runner.
import { it } from 'node:test'
import { escapeHtml } from '../../src/utils/helper'
import { getOSImage, getOSName } from '../../src/utils/osImageHelper'

it('resolves webp OS logo paths for iStoreOS, Astra Linux, OpenCloudOS, and supports AOSC OS', () => {
  assert.equal(getOSImage('iStoreOS 22.03'), '/assets/logo/os-istore.webp')
  assert.equal(getOSImage('Astra Linux 1.7'), '/assets/logo/os-astar.webp')
  assert.equal(getOSImage('OpenCloudOS 9'), '/assets/logo/os-OpenCloudOS.webp')
  assert.equal(getOSImage('AOSC OS'), '/assets/logo/os-aosc.svg')
  assert.equal(getOSName('aosc-os'), 'AOSC OS')
})

it('escapes HTML special characters in tooltip labels', () => {
  assert.equal(
    escapeHtml('<img src="x" onerror=\'alert(1)\'> & Tokyo'),
    '&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&#39;&gt; &amp; Tokyo',
  )
  assert.equal(escapeHtml('Shanghai CT'), 'Shanghai CT')
})
