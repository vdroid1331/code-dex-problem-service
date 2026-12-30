int rand10() {
    int value;
    do value = (rand7() - 1) * 7 + rand7(); while (value > 40);
    return value % 10 + 1;
}
