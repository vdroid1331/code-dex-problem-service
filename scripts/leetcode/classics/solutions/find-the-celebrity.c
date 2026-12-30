int findCelebrity(int n) {
    int star = 0;
    for (int i = 1; i < n; i++) if (knows(star, i)) star = i;
    for (int i = 0; i < n; i++) if (i != star && (knows(star, i) || !knows(i, star))) return -1;
    return star;
}
