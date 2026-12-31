int houseCount(struct Street* street, int k) {
    while (!streetIsDoorOpen(street)) streetMoveRight(street);
    // The last open door that is met within k steps is the first one again
    int count = 0;
    for (int i = 1; i <= k; i++) {
        streetMoveRight(street);
        if (streetIsDoorOpen(street)) {
            count = i;
            streetCloseDoor(street);
        }
    }
    return count;
}
