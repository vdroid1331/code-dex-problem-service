static bool seen[401][801];
static void go(struct Robot* robot, int row, int col, int way) {
    static const int step[] = {-1, 0, 1, 0, -1};
    seen[row][col] = true;
    robotClean(robot);
    for (int i = 0; i < 4; i++) {
        int r = row + step[way], c = col + step[way + 1];
        if (!seen[r][c] && robotMove(robot)) {
            go(robot, r, c, way);
            robotTurnLeft(robot);
            robotTurnLeft(robot);
            robotMove(robot);
            robotTurnRight(robot);
            robotTurnRight(robot);
        }
        way = (way + 1) % 4;
        robotTurnRight(robot);
    }
}
void cleanRoom(struct Robot* robot) { go(robot, 200, 400, 0); }
