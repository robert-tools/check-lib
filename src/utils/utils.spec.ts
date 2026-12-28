import { _isJSON, getJSON, getMatch } from './utils';

describe('✅ getMatch()', () => {
    const FN = getMatch;
    it('should return the first capturing group if it exists', () => {
        const content = 'Hello World';
        const regex = /(Hello) (World)/;
        expect(FN(content, regex)).toEqual('Hello');
    });

    it('should return the full match if no capturing group exists', () => {
        const content = 'Hello World';
        const regex = /Hello World/;
        expect(FN(content, regex)).toEqual('Hello World');
    });

    it('should return undefined if no match is found', () => {
        const content = 'Hello World';
        const regex = /Goodbye/;
        expect(FN(content, regex)).toBeUndefined();
    });
});
describe('✅ isJSON()', () => {
    const FN = _isJSON;
    it('should return true for plain objects', () => {
        expect(FN({ key: 'value' })).toEqual(true);
    });

    it('should return false for arrays', () => {
        expect(FN([1, 2, 3])).toEqual(false);
    });

    it('should return false for non-object types', () => {
        expect(FN('string')).toEqual(false);
        expect(FN(123)).toEqual(false);
        expect(FN(null)).toEqual(false);
        expect(FN(undefined)).toEqual(false);
    });
});
describe('✅ getJSON()', () => {
    const FN = getJSON;
    it('should return the parsed JSON object', () => {
        const content = '{"key": "value"}';
        expect(FN(content)).toEqual({ key: 'value' });
    });

    it('should return the nested JSON object if base is specified', () => {
        const content = '{"base": {"key": "value"}}';
        expect(FN(content, { base: 'base' })).toEqual({ key: 'value' });
    });
    it('should return an empty object if base is not found in the nested JSON object', () => {
        const content = '{"base": {"key": "value"}}';
        expect(FN(content, { base: 'foo' })).toEqual({});
    });

    it('should return an empty object if JSON is invalid', () => {
        const content = 'invalid JSON';
        expect(FN(content)).toEqual({});
    });
    it('should return an empty object if the content is invalid', () => {
        const content = 'invalid';
        expect(FN(content)).toEqual({});
    });
});
describe('getValue()', () => {
    const { getValue } = require('./utils');
    const FN = getValue;
    it('should return the regex match for string values', () => {
        const check = { value: 'Hello World' };
        const content = 'Hello World';
        expect(FN(check, content)).toEqual('Hello World');
    });
    it('should return the regex match for string values case insensitive', () => {
        const check = { value: 'Hello World', opts: { caseSensitive: false } };
        const content = 'Hello world';
        expect(FN(check, content)).toEqual('Hello world');
    });
    it('should return the regex match for string values case insensitive', () => {
        const check = { value: 'Hello world', opts: { caseSensitive: false } };
        const content = 'Hello World';
        expect(FN(check, content)).toEqual('Hello World');
    });
    it('should return match for specific regex ', () => {
        const check = { value: 'Hello World', regex: /\d+/ };
        const content = '2004 Hello World';
        expect(FN(check, content)).toEqual('2004');
    });

    it('should return the JSON object for JSON values', () => {
        const check = { value: { key: 'value' } };
        const content = '{"key": "value"}';
        expect(FN(check, content)).toEqual({ key: 'value' });
    });
});
