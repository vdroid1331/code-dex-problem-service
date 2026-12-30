class Solution:
    def cleanRoom(self, robot):
        seen = set()
        def go(row, col, down, right):
            seen.add((row, col))
            robot.clean()
            for _ in range(4):
                if (row + down, col + right) not in seen and robot.move():
                    go(row + down, col + right, down, right)
                    robot.turnRight()
                    robot.turnRight()
                    robot.move()
                    robot.turnRight()
                    robot.turnRight()
                robot.turnRight()
                down, right = right, -down
        go(0, 0, -1, 0)
