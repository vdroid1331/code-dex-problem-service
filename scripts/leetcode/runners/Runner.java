import java.io.*;
import java.lang.reflect.InvocationTargetException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import javax.tools.*;

/**
 * Same job and result lines as runner.py. Compiles and runs in one JVM, which is much faster.
 * Programs that are too slow can't be stopped, so it ends after some of them. verify.js starts it
 * again for the jobs that are left.
 */
public class Runner {
    static final long TIMEOUT_SECONDS = 4;
    static final int MAX_STUCK = 4;
    static int stuck = 0;
    static final JavaCompiler COMPILER = ToolProvider.getSystemJavaCompiler();
    static final StandardJavaFileManager FILES = COMPILER.getStandardFileManager(null, null, null);

    public static void main(String[] args) throws Exception {
        PrintStream out = System.out;
        System.setErr(new PrintStream(OutputStream.nullOutputStream()));
        BufferedReader jobs = new BufferedReader(new InputStreamReader(System.in));
        for (String line; (line = jobs.readLine()) != null; ) {
            String[] fields = line.split("\t", -1);
            StringBuilder results = new StringBuilder(fields[0]);
            Map<String, byte[]> classes = new HashMap<>();
            String error = compile(decode(fields[1]), classes);
            for (int i = 2; i < fields.length; i++) {
                String result = error != null ? error : stuck >= MAX_STUCK ? "!timeout" : run(classes, decode(fields[i]));
                results.append('\t').append(Base64.getEncoder().encodeToString(result.getBytes(StandardCharsets.UTF_8)));
            }
            out.println(results);
            out.flush();
            if (stuck >= MAX_STUCK) break;
        }
        System.exit(0);
    }

    static String decode(String text) {
        return new String(Base64.getDecoder().decode(text), StandardCharsets.UTF_8);
    }

    static String compile(String code, Map<String, byte[]> classes) {
        JavaFileObject source = new SimpleJavaFileObject(URI.create("string:///Main.java"), JavaFileObject.Kind.SOURCE) {
            @Override public CharSequence getCharContent(boolean ignore) { return code; }
        };
        JavaFileManager files = new ForwardingJavaFileManager<JavaFileManager>(FILES) {
            @Override public JavaFileObject getJavaFileForOutput(Location location, String name, JavaFileObject.Kind kind, FileObject sibling) {
                return new SimpleJavaFileObject(URI.create("mem:///" + name + ".class"), kind) {
                    @Override public OutputStream openOutputStream() {
                        return new ByteArrayOutputStream() {
                            @Override public void close() { classes.put(name, toByteArray()); }
                        };
                    }
                };
            }
        };
        StringWriter errors = new StringWriter();
        boolean built = COMPILER.getTask(errors, files, null, List.of("-proc:none", "-nowarn"), null, List.of(source)).call();
        return built ? null : "!compile " + errors.toString().substring(0, Math.min(300, errors.toString().length()));
    }

    /** New classes for each test, so that nothing static is left from the one before. */
    static String run(Map<String, byte[]> classes, String input) {
        ClassLoader loader = new ClassLoader() {
            @Override protected Class<?> findClass(String name) throws ClassNotFoundException {
                byte[] code = classes.get(name);
                if (code == null) throw new ClassNotFoundException(name);
                return defineClass(name, code, 0, code.length);
            }
        };
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        System.setIn(new ByteArrayInputStream(input.getBytes(StandardCharsets.UTF_8)));
        System.setOut(new PrintStream(output, true));
        FutureTask<String> task = new FutureTask<>(() -> {
            try {
                var main = loader.loadClass("Main").getDeclaredMethod("main", String[].class);
                main.setAccessible(true);
                main.invoke(null, (Object) new String[0]);
                System.out.flush();
                return "=" + output;
            } catch (InvocationTargetException error) {
                return "!" + error.getCause();
            }
        });
        Thread thread = new Thread(null, task, "test", 64 << 20);
        thread.setDaemon(true);
        thread.start();
        try {
            return task.get(TIMEOUT_SECONDS, TimeUnit.SECONDS);
        } catch (TimeoutException error) {
            stuck++;
            return "!timeout";
        } catch (Exception error) {
            return "!" + error;
        }
    }
}
