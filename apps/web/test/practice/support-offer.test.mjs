import assert from 'node:assert/strict';
import {test} from 'node:test';
import {markSupportOfferShown, shouldShowSupportOffer, snoozeSupportOffer} from '../../src/practice/support-offer.ts';
import {isSignInOfferVisible, setSignInOfferVisible} from '../../src/infrastructure/cloud/cloud-prompt.ts';

const day = 24 * 60 * 60 * 1000;
const page = {url: 'https://donatello.to/example', signInOffered: false};

function memoryStorage() {
    const values = new Map();
    return {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)};
}

test('is shown once for each module', () => {
    const storage = memoryStorage();
    assert.equal(shouldShowSupportOffer('awakening', page, storage, 0), true);
    markSupportOfferShown('awakening', storage);
    assert.equal(shouldShowSupportOffer('awakening', page, storage, 1000 * day), false);
    assert.equal(shouldShowSupportOffer('control', page, storage, 0), true);
});

test('stays hidden for 90 days after "not now" or following the link', () => {
    const storage = memoryStorage();
    const now = 1_000 * day;
    snoozeSupportOffer(storage, now);
    assert.equal(shouldShowSupportOffer('control', page, storage, now + 90 * day - 1), false);
    assert.equal(shouldShowSupportOffer('control', page, storage, now + 90 * day), true);
});

test('is not shown next to the sign-in offer, without an address or without storage', () => {
    const storage = memoryStorage();
    assert.equal(shouldShowSupportOffer('awakening', {...page, signInOffered: true}, storage), false);
    assert.equal(shouldShowSupportOffer('awakening', {...page, url: ''}, storage), false);
    assert.equal(shouldShowSupportOffer('awakening', page, undefined), false);
    assert.equal(isSignInOfferVisible(), false);
    setSignInOfferVisible(true);
    assert.equal(isSignInOfferVisible(), true);
    setSignInOfferVisible(false);
});

test('damaged or unavailable storage does not break the result', () => {
    const broken = memoryStorage();
    broken.setItem('rdlearn.support-offer', 'not json');
    assert.equal(shouldShowSupportOffer('awakening', page, broken), true);
    const closed = {
        getItem: () => {
            throw new Error('blocked');
        },
        setItem: () => {
            throw new Error('blocked');
        },
    };
    assert.doesNotThrow(() => markSupportOfferShown('awakening', closed));
    assert.doesNotThrow(() => snoozeSupportOffer(closed));
});
