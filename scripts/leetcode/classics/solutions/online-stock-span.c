typedef struct {
    int size;
    int prices[10000], spans[10000];
} StockSpanner;

StockSpanner* stockSpannerCreate(void) { return calloc(1, sizeof(StockSpanner)); }

int stockSpannerNext(StockSpanner* obj, int price) {
    int span = 1;
    while (obj->size && obj->prices[obj->size - 1] <= price) span += obj->spans[--obj->size];
    obj->prices[obj->size] = price;
    return obj->spans[obj->size++] = span;
}

void stockSpannerFree(StockSpanner* obj) { free(obj); }
