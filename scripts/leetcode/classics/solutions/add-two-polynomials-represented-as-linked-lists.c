struct PolyNode* addPoly(struct PolyNode* poly1, struct PolyNode* poly2) {
    struct PolyNode start = {0}, *last = &start;
    while (poly1 && poly2) {
        if (poly1->power == poly2->power) {
            poly1->coefficient += poly2->coefficient;
            poly2 = poly2->next;
            if (poly1->coefficient == 0) {
                poly1 = poly1->next;
                continue;
            }
        }
        struct PolyNode** next = poly2 && poly2->power > poly1->power ? &poly2 : &poly1;
        last = last->next = *next;
        *next = (*next)->next;
    }
    last->next = poly1 ? poly1 : poly2;
    return start.next;
}
