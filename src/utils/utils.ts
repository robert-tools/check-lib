import { $string } from '@robert.tools/typings';
import type { OPTS, CHECK_ITEM } from '../types';

/**
 * 🎯 Get the first match of a regex in a string
 * @param {string} content ➡️ the string to search in
 * @param {RegExp} regex ➡️ the regex to match
 * @returns {$string} 📤 the first match or undefined if no match is found
 */
export const getMatch = (content: string, regex: RegExp): $string => {
    const match = content.match(regex);
    return match && match.length > 1 ? match[1] : match ? match[0] : undefined;
};

/**
 * 🎯 Check if a value is a plain JSON object
 * @param {any} value ➡️ the value to check
 * @returns {boolean} 📤 true if the value is a plain JSON object, false otherwise
 * @todo move to utils-lib ?
 */
export const _isJSON = (value: any) =>
    typeof value === 'object' &&
    !Array.isArray(value) &&
    value !== null &&
    value !== undefined;

/**
 * 🎯 Get the JSON object from a string
 * @param {string} content ➡️ the string to parse as JSON
 * @param {OPTS} opts ➡️ optional parsing options
 * @returns {object} 📤 the parsed JSON object or an empty object if parsing fails
 */
export const getJSON = (content: string, opts: OPTS = {}) => {
    try {
        const json = JSON.parse(content);
        if (opts.base) {
            console.log(json)
            return json[opts.base] || {};

        }
        return json;
    } catch {
        return {};
    }
};

/**
 * 🎯 Get the value from a check item based on its type (JSON or string)
 * @param {CHECK_ITEM} check ➡️ the check item containing the value and options
 * @param {string} content ➡️ the string to extract the value from
 * @returns {$string | object} 📤 the extracted value, either as a string or a JSON object
 */
export const getValue = (
    check: CHECK_ITEM,
    content: string
): $string | object => {
    const isJSON = _isJSON(check.value);
    const isArray = Array.isArray(check.value) === true;
    const list = [];
    const opts = check.opts || {};
    if (isArray) {
        for (const item of check.value) {
            const isString = typeof item === 'string';
            const regexOpts = opts.caseSensitive === false ? 'mi' : 'm';
            const regexStr = isString ? item.replace(/\s/g, '\\s*') : '';
            const defaultRegex = new RegExp(regexStr, regexOpts);
            const regex = check.regex ? check.regex : defaultRegex;
            const value = getMatch(content, regex);
            if (value !== undefined) {
                list.push(value);
            }
        }
    }
    const isString = typeof check.value === 'string';
    const regexOpts = opts.caseSensitive === false ? 'mi' : 'm';
    const regexStr = isString ? check.value.replace(/\s/g, '\\s*') : '';
    const defaultRegex = new RegExp(regexStr, regexOpts);
    const regex = check.regex ? check.regex : defaultRegex;
    const regexValue = getMatch(content, regex);
    return isArray ? list : isJSON ? getJSON(content, check.opts) : regexValue;
};
