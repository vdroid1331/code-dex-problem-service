func reverseBits(n int) int {
	return int(int32(bits.Reverse32(uint32(n))))
}
