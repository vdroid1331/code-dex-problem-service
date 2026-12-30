class Solution {
    private String s;
    private int at = 0;
    public Node expTree(String s) {
        this.s = s;
        return sum();
    }
    private boolean isNext(String signs) { return at < s.length() && signs.indexOf(s.charAt(at)) >= 0; }
    private Node sum() {
        Node node = product();
        while (isNext("+-")) node = new Node(s.charAt(at++), node, product());
        return node;
    }
    private Node product() {
        Node node = atom();
        while (isNext("*/")) node = new Node(s.charAt(at++), node, atom());
        return node;
    }
    private Node atom() {
        char c = s.charAt(at++);
        if (c != '(') return new Node(c);
        Node node = sum();
        at++;
        return node;
    }
}
