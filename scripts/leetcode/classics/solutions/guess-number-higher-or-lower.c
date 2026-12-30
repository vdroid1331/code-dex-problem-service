int guessNumber(int n) {
    int low = 1, high = n;
    while (low < high) {
        int middle = low + (high - low) / 2;
        if (guess(middle) <= 0) high = middle;
        else low = middle + 1;
    }
    return low;
}
