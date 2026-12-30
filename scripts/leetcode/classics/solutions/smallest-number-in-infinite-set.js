class SmallestInfiniteSet {
    constructor() { this.gone = new Set(); }

    popSmallest() {
        let smallest = 1;
        while (this.gone.has(smallest)) smallest++;
        this.gone.add(smallest);
        return smallest;
    }

    addBack(num) { this.gone.delete(num); }
}
