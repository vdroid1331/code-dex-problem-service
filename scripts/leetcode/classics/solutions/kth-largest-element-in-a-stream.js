class KthLargest {
    constructor(k, nums) {
        this.k = k;
        this.largest = nums.sort((a, b) => b - a).slice(0, k);
    }

    add(val) {
        const at = this.largest.findIndex((item) => item < val);
        this.largest.splice(at === -1 ? this.largest.length : at, 0, val);
        this.largest.length = Math.min(this.largest.length, this.k);
        return this.largest[this.k - 1];
    }
}
