class BoundedBlockingQueue {
    size_t capacity;
    queue<int> items;
    mutex lock;
    condition_variable changed;
public:
    BoundedBlockingQueue(int capacity) : capacity(capacity) {}
    void enqueue(int element) {
        unique_lock<mutex> guard(lock);
        changed.wait(guard, [this] { return items.size() < capacity; });
        items.push(element);
        changed.notify_all();
    }
    int dequeue() {
        unique_lock<mutex> guard(lock);
        changed.wait(guard, [this] { return !items.empty(); });
        int item = items.front();
        items.pop();
        changed.notify_all();
        return item;
    }
    int size() {
        lock_guard<mutex> guard(lock);
        return items.size();
    }
};
