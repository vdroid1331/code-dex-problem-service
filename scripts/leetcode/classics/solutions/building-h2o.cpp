class H2O {
    mutex lock;
    condition_variable changed;
    int hydrogens = 0, oxygens = 0;
    void release(int& count, int most, function<void()>& act) {
        unique_lock<mutex> guard(lock);
        changed.wait(guard, [&] { return count < most; });
        act();
        count++;
        if (hydrogens == 2 && oxygens == 1) hydrogens = oxygens = 0;
        changed.notify_all();
    }
public:
    void hydrogen(function<void()> releaseHydrogen) { release(hydrogens, 2, releaseHydrogen); }
    void oxygen(function<void()> releaseOxygen) { release(oxygens, 1, releaseOxygen); }
};
