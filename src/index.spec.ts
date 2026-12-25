/**
 * 🧪 testing module
 * @version 1.0.0
 * @date 2026-12-25
 * @license MIT
 * @author Robert Willemelis <github.com/willi84>
 */
import { sample } from './index';

describe('@robert.tools/check-lib', () => {
    it('should return a check-lib string', () => {
        expect(sample('hello')).toBe('sample: hello');
    });

    it('should return a check-lib string with empty input', () => {
        expect(sample('')).toBe('sample: ');
    });
});
