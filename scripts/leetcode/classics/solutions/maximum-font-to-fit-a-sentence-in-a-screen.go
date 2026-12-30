func maxFont(text string, w int, h int, fonts []int, fontInfo FontInfo) int {
    at := sort.Search(len(fonts), func(i int) bool {
        width := 0
        for _, letter := range []byte(text) {
            width += fontInfo.GetWidth(fonts[i], letter)
        }
        return width > w || fontInfo.GetHeight(fonts[i]) > h
    })
    if at == 0 {
        return -1
    }
    return fonts[at-1]
}
