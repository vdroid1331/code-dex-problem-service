class QueryBatcher {
    queryMultiple: (keys: string[]) => Promise<string[]>;
    t: number;
    waiting: { key: string; resolve: (value: string) => void }[] = [];
    isBreak = false;

    constructor(queryMultiple: (keys: string[]) => Promise<string[]>, t: number) {
        this.queryMultiple = queryMultiple;
        this.t = t;
    }

    getValue(key: string): Promise<string> {
        return new Promise((resolve) => {
            this.waiting.push({ key, resolve });
            if (!this.isBreak) this.ask();
        });
    }

    ask() {
        const asked = this.waiting;
        this.waiting = [];
        this.isBreak = asked.length > 0;
        if (!this.isBreak) return;
        setTimeout(() => this.ask(), this.t);
        this.queryMultiple(asked.map(({ key }) => key)).then((values) => asked.forEach(({ resolve }, i) => resolve(values[i])));
    }
}
