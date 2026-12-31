int houseCount(struct Street* street, int k) {
    for (int i = 0; i < k; i++) {
        streetOpenDoor(street);
        streetMoveRight(street);
    }
    int count = 0;
    for (; streetIsDoorOpen(street); count++) {
        streetCloseDoor(street);
        streetMoveRight(street);
    }
    return count;
}
