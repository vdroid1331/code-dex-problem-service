class TrafficLight {
    mutex lock;
    int green = 1;
public:
    void carArrived(int carId, int roadId, int direction, function<void()> turnGreen, function<void()> crossCar) {
        lock_guard<mutex> guard(lock);
        if (green != roadId) turnGreen();
        green = roadId;
        crossCar();
    }
};
