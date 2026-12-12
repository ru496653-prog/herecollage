import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next";
import firebaseRulesPlugin from "@firebase/eslint-plugin-security-rules";

export default defineConfig([
    globalIgnores([".next/**", ".next-dev/**", "out/**", "build/**", "dist/**", "next-env.d.ts"]),
    {
        extends: [...next],
    },
    firebaseRulesPlugin.configs["flat/recommended"],
]);
