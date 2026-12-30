function minmaxGasDist(stations, k) {
    let [low, high] = [0, 1e8];
    while (high - low > 1e-7) {
        const middle = (low + high) / 2;
        let needed = 0;
        for (let i = 1; i < stations.length; i++) needed += Math.floor((stations[i] - stations[i - 1]) / middle);
        if (needed <= k) high = middle;
        else low = middle;
    }
    return high;
}
