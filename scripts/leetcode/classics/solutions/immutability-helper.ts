class ImmutableHelper {
    obj: any;

    constructor(obj: any) {
        this.obj = obj;
    }

    produce(mutator: (proxy: any) => void): any {
        // The copies of the objects that are on the way to a change
        const draft = (original: any, changed: () => void) => {
            let copy: any;
            const children = new Map<PropertyKey, any>();
            const change = () => {
                if (copy) return;
                copy = Array.isArray(original) ? [...original] : { ...original };
                changed();
            };
            const proxy: any = new Proxy(original, {
                get: (_, key) => {
                    const value = (copy ?? original)[key];
                    if (value === null || typeof value !== "object") return value;
                    if (!children.has(key)) {
                        const child = draft(value, () => {
                            change();
                            copy[key] = child.result();
                        });
                        children.set(key, child);
                    }
                    return children.get(key).proxy;
                },
                set: (_, key, value) => {
                    change();
                    copy[key] = value;
                    return true;
                }
            });
            return { proxy, result: () => copy ?? original };
        };
        const root = draft(this.obj, () => {});
        mutator(root.proxy);
        return root.result();
    }
}
