const fs = require("fs");
const path = require("path");
const definitions = require("../manifest-src/definitions");

const PACKAGE_JSON_PATH = path.join(__dirname, "../package.json");

function createPlatformProps(name, description) {
    const props = {};
    const baseProp = `mcu-debug.${name}`;

    props[baseProp] = {
        type: ["string", "null"],
        default: null,
        description,
    };

    ["linux", "osx", "windows"].forEach((platform) => {
        props[`${baseProp}.${platform}`] = {
            type: ["string", "null"],
            default: null,
            description,
        };
    });

    return props;
}

function generateConfiguration() {
    // Group 1: General Settings
    const generalProperties = {
        "mcu-ai-debug.cockpit.sessionMode": {
            type: "string", enum: ["independent", "current"], default: "current",
            enumDescriptions: ["Start an independent session (existing behavior).", "Automatically share this window's VS Code/F5 debug session. No second GDB or debug server."],
            description: "Default AI Cockpit session mode. The toolbar remembers this window's workspace choice separately. Connections stay bound to their chosen session.",
        },
        "mcu-debug.enableTelemetry": {
            type: "boolean",
            default: true,
            description: "Enable Telemetry for the Mcu-Debug Extension.",
        },
        "mcu-debug.dbgServerLogfile": {
            type: ["string", "null"],
            default: null,
            description: "Logs the contents of the gdb-server terminal. Use ${PID} in the file name to make it unique per VSCode session",
        },
    };

    // Group 2: Toolchain Paths
    const toolchainProperties = {
        ...createPlatformProps("armToolchainPath", "Path to the ARM Toolchain. If not set, the extension will look in the system path."),
        ...createPlatformProps("gdbPath", "Path to the GDB executable. If not set, the extension will look in the system path."),
        ...createPlatformProps("objdumpPath", "Path to the objdump executable. If not set, the extension will look in the system path."),
    };

    // Group 3: GDB Server Paths
    const serverProperties = {
        ...createPlatformProps("jlinkGDBServerPath", "Path to the J-Link GDB Server. If not set, the extension will look in the system path."),
        ...createPlatformProps("openocdPath", "Path to the OpenOCD executable. If not set, the extension will look in the system path."),
        ...createPlatformProps("pyocdPath", "Path to the PyOCD executable. If not set, the extension will look in the system path."),
        ...createPlatformProps("stlinkPath", "Path to the ST-Link GDB Server. If not set, the extension will look in the system path."),
        ...createPlatformProps("stutilPath", "Path to the ST-Util GDB Server. If not set, the extension will look in the system path."),
        ...createPlatformProps("PEGDBServerPath", "Path to the PE Micro GDB Server. If not set, the extension will look in the system path."),
    };

    // Group 4: Legacy MCP bridge (opt-in; CLI is the supported AI interface).
    const mcpProperties = {
        "mcu-ai-debug.enableMcp": {
            type: "boolean",
            default: false,
            description: "(Deprecated) Enable the legacy Live Watch MCP server and workspace port file. Disabled by default; use the mcu-ai-debug CLI for AI-assisted debugging.",
            deprecationMessage: "Deprecated: use the mcu-ai-debug CLI for AI-assisted debugging. This setting remains available for legacy MCP clients.",
        },
        "mcu-ai-debug.mcpRequireManualRecording": {
            type: "boolean",
            default: false,
            description: "(Deprecated) Require manual Start/Stop for legacy MCP recording requests.",
        },
        "mcu-ai-debug.mcpRecordingMaxDuration": {
            type: "number",
            default: 30,
            description: "(Deprecated) Maximum automatic legacy MCP recording duration in seconds.",
        },
        "mcu-ai-debug.mcpManualRecordingMaxDuration": {
            type: "number",
            default: 60,
            description: "(Deprecated) Maximum manual legacy MCP recording duration in seconds.",
        },
        "mcu-ai-debug.mcpPreferredPort": {
            type: "number",
            default: 51234,
            minimum: 1,
            maximum: 65535,
            description: "(Deprecated) Preferred localhost port for the legacy MCP server.",
        },
        "mcu-ai-debug.mcpPortSearchRange": {
            type: "number",
            default: 100,
            minimum: 1,
            maximum: 1000,
            description: "(Deprecated) Number of ports to try for the legacy MCP server.",
        },
    };

    return [
        {
            title: "MCU Debug: General",
            properties: generalProperties,
        },
        {
            title: "MCU Debug: Toolchain Paths",
            properties: toolchainProperties,
        },
        {
            title: "MCU Debug: GDB Server Paths",
            properties: serverProperties,
        },
        {
            title: "MCU Debug: MCP AI Integration (Deprecated)",
            properties: mcpProperties,
        },
    ];
}

function generateDebuggers() {
    const commonProps = { ...definitions };

    // Launch specific properties
    const launchProps = {
        ...commonProps,
    };

    // Attach specific properties
    const attachProps = {
        ...commonProps,
    };

    return [
        {
            type: "mcu-debug",
            label: "MCU Debug",
            program: "./dist/adapter.js",
            runtime: "node",
            languages: ["c", "cpp", "rust"],
            configurationAttributes: {
                launch: {
                    required: ["executable"],
                    properties: launchProps,
                },
                attach: {
                    required: ["executable"],
                    properties: attachProps,
                },
            },
            initialConfigurations: [
                {
                    type: "mcu-debug",
                    request: "launch",
                    name: "MCU Debug: J-Link",
                    servertype: "jlink",
                    device: "STM32F103C8",
                    interface: "swd",
                    executable: "${workspaceFolder}/build/firmware.elf",
                    runToEntryPoint: "main",
                },
            ],
            configurationSnippets: [
                {
                    label: "MCU Debug: JLink",
                    description: "Debugs an embedded microcontroller using GDB + JLink",
                    body: {
                        cwd: '^"\\${workspaceFolder}"',
                        executable: "${1:./bin/executable.elf}",
                        name: "${6:Debug with JLink}",
                        request: "launch",
                        type: "mcu-debug",
                        device: "",
                        runToEntryPoint: "main",
                        debugFlags: {
                            gdbTraces: false,
                        },
                        servertype: "jlink",
                    },
                },
                {
                    label: "MCU Debug: OpenOCD",
                    description: "Debugs an embedded microcontroller using GDB + OpenOCD",
                    body: {
                        cwd: '^"\\${workspaceRoot}"',
                        executable: "${1:./bin/executable.elf}",
                        name: "${6:Debug with OpenOCD}",
                        request: "launch",
                        type: "mcu-debug",
                        servertype: "openocd",
                        configFiles: [],
                        searchDir: [],
                        runToEntryPoint: "main",
                        debugFlags: {
                            gdbTraces: false,
                        },
                    },
                },
                {
                    label: "MCU Debug: ST-LINK",
                    description: "Debugs an embedded microcontroller using GDB + ST-LINK_gdbserver from STMicroelectronics",
                    body: {
                        cwd: '^"\\${workspaceFolder}"',
                        executable: "${1:./bin/executable.elf}",
                        name: "${6:Debug with ST-Link}",
                        request: "launch",
                        type: "mcu-debug",
                        runToEntryPoint: "main",
                        debugFlags: {
                            gdbTraces: false,
                        },
                        servertype: "stlink",
                    },
                },
                {
                    label: "MCU Debug: PyOCD",
                    description: "Debugs an embedded microcontroller using GDB + PyOCD",
                    body: {
                        cwd: '^"\\${workspaceFolder}"',
                        executable: "${1:./bin/executable.elf}",
                        name: "${6:Debug with PyOCD}",
                        request: "launch",
                        type: "mcu-debug",
                        runToEntryPoint: "main",
                        debugFlags: {
                            gdbTraces: false,
                        },
                        servertype: "pyocd",
                    },
                },
                {
                    label: "MCU Debug: Probe-RS (experimental)",
                    description: "Debugs an embedded microcontroller using GDB + Probe-RS",
                    body: {
                        cwd: '^"\\${workspaceFolder}"',
                        executable: "${1:./bin/executable.elf}",
                        name: "${6:Debug with Probe-RS (experimental)}",
                        request: "launch",
                        type: "mcu-debug",
                        loadFiles: [],
                        device: "specify-your-chip-here",
                        serialNumber: "optional-board-serial-number",
                        interface: "swd",
                        runToEntryPoint: "main",
                        debugFlags: {
                            gdbTraces: false,
                        },
                        servertype: "probe-rs",
                    },
                },
            ],
        },
    ];
}

function updatePackageJson() {
    const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, "utf8"));

    // Keep packaging scripts non-recursive.
    if (pkg.scripts) {
        pkg.scripts["vscode:prepublish"] = "npm --prefix ../shared run build && npm run build:ts";
        pkg.scripts["package"] = "vsce package --no-dependencies";

        // Unified VSIX is the default packaging strategy.
        for (const target of ["darwin-arm64", "darwin-x64", "linux-x64", "linux-arm64", "win32-x64"]) {
            delete pkg.scripts[`package:${target}`];
        }
    }

    // Keep fork-owned Live Watch contributions reproducible with manifest generation.
    const watchViews = pkg.contributes.views["mcu-ai-debug"];
    const gdbWatch = watchViews.find(view => view.id === "mcu-debug.liveWatch");
    if (gdbWatch) {
        Object.assign(gdbWatch, { name: "GDB Live Watch", contextualTitle: "GDB Live Watch", order: 1 });
        delete gdbWatch.when;
    }
    if (!watchViews.some(view => view.id === "mcu-ai-debug.rttLiveWatch")) watchViews.push({
        type: "webview", id: "mcu-ai-debug.rttLiveWatch", name: "JSON Live Watch",
        contextualTitle: "JSON Live Watch", icon: "$(broadcast)", order: 2,
    });
    Object.assign(watchViews.find(view => view.id === "mcu-ai-debug.rttLiveWatch"), { name: "JSON Live Watch", contextualTitle: "JSON Live Watch" });
    const rttCommands = [
        ["copyFirmwarePrompt", "Copy Firmware Prompt", "$(copy)", ""],
        ["saveSnapshot", "Save Snapshot", "$(save)", ""],
        ["startRecording", "Start Recording", "$(record)", " && !mcu-ai-debug:isRttWatchRecording"],
        ["stopRecording", "Stop Recording", "$(debug-stop)", " && mcu-ai-debug:isRttWatchRecording"],
        ["openGraph", "Open Real-Time Graph", "$(graph-line)", ""],
        ["clear", "Clear JSON Samples", "$(clear-all)", ""],
    ];
    for (const [action, title, icon, condition] of rttCommands) {
        const command = `mcu-ai-debug.rttWatch.${action}`;
        const contribution = pkg.contributes.commands.find(item => item.command === command);
        if (contribution) Object.assign(contribution, { category: "JSON Live Watch", title, icon });
        else pkg.contributes.commands.push({ command, category: "JSON Live Watch", title, icon });
        if (action === "copyFirmwarePrompt") {
            pkg.contributes.menus["view/title"] = pkg.contributes.menus["view/title"].filter(item => item.command !== command);
            continue;
        }
        if (!pkg.contributes.menus["view/title"].some(item => item.command === command)) pkg.contributes.menus["view/title"].push({
            command, when: "view == mcu-ai-debug.rttLiveWatch" + condition, group: "navigation",
        });
    }

    // Update configuration
    pkg.contributes.configuration = generateConfiguration();

    // Update debuggers
    pkg.contributes.debuggers = generateDebuggers();

    fs.writeFileSync(PACKAGE_JSON_PATH, JSON.stringify(pkg, null, 2) + "\n");
    console.log("Updated package.json");

    generateMarkdownReference();
}

function generateMarkdownReference() {
    const MARKDOWN_PATH = path.join(__dirname, "../../../apps/docs/docs/reference/launch-properties.md");

    const leaves = [];

    function isLeaf(node) {
        if (!node || typeof node !== "object") return false;
        if (node.properties && typeof node.properties === "object") return false;
        if (node.type && node.type !== "object") return true;

        const hasNestedKeys = Object.keys(node).some((key) => {
            if (
                [
                    "type",
                    "description",
                    "default",
                    "enum",
                    "properties",
                    "items",
                    "required",
                    "anyOf",
                    "oneOf",
                    "deprecationMessage",
                    "minimum",
                    "maximum",
                    "multipleOf",
                    "pattern",
                    "additionalProperties",
                ].includes(key)
            ) {
                return false;
            }
            const val = node[key];
            return val && typeof val === "object";
        });
        if (!hasNestedKeys && node.description) {
            return true;
        }
        return false;
    }

    function recurse(node, pathStr) {
        if (!node || typeof node !== "object") return;

        const hasNestedItems =
            node.type === "array" &&
            node.items &&
            typeof node.items === "object" &&
            (node.items.properties ||
                Object.keys(node.items).some((k) => {
                    if (
                        [
                            "type",
                            "description",
                            "default",
                            "enum",
                            "properties",
                            "items",
                            "required",
                            "anyOf",
                            "oneOf",
                            "deprecationMessage",
                            "minimum",
                            "maximum",
                            "multipleOf",
                            "pattern",
                            "additionalProperties",
                        ].includes(k)
                    ) {
                        return false;
                    }
                    return node.items[k] && typeof node.items[k] === "object";
                }));

        if (hasNestedItems) {
            if (node.description) {
                leaves.push({
                    name: pathStr,
                    type: "array",
                    description: node.description,
                    default: node.default,
                    raw: node,
                });
            }
            recurse(node.items, `${pathStr}[]`);
            return;
        }

        if (isLeaf(node)) {
            leaves.push({
                name: pathStr,
                type: Array.isArray(node.type) ? node.type.join(" | ") : node.type || "any",
                description: node.description || "",
                default: node.default,
                raw: node,
            });
            return;
        }

        if (node.properties && typeof node.properties === "object") {
            if (Array.isArray(node.type) && node.description) {
                leaves.push({
                    name: pathStr,
                    type: node.type.join(" | "),
                    description: node.description,
                    default: node.default,
                    raw: node,
                });
            }
            for (const [key, val] of Object.entries(node.properties)) {
                recurse(val, pathStr ? `${pathStr}.${key}` : key);
            }
            return;
        }

        const entries = Object.entries(node).filter(([key, val]) => {
            if (
                [
                    "type",
                    "description",
                    "default",
                    "enum",
                    "properties",
                    "items",
                    "required",
                    "anyOf",
                    "oneOf",
                    "deprecationMessage",
                    "minimum",
                    "maximum",
                    "multipleOf",
                    "pattern",
                    "additionalProperties",
                ].includes(key)
            ) {
                return false;
            }
            return val && typeof val === "object";
        });

        if (entries.length > 0) {
            for (const [key, val] of entries) {
                recurse(val, pathStr ? `${pathStr}.${key}` : key);
            }
        }
    }

    for (const [key, val] of Object.entries(definitions)) {
        recurse(val, key);
    }

    function getLaunchAttachBoth(name, prop) {
        const desc = (prop.description || "").toLowerCase();
        const nameLower = name.toLowerCase();

        if (nameLower.includes("launch") && !nameLower.includes("attach")) {
            return "launch";
        }
        if (nameLower.includes("attach") && !nameLower.includes("launch")) {
            return "attach";
        }
        if (desc.includes("ignored for attach") || desc.includes("applies to launch") || desc.includes("launch only")) {
            return "launch";
        }
        if (desc.includes("ignored for launch") || desc.includes("applies to attach") || desc.includes("attach only")) {
            return "attach";
        }
        return "both";
    }

    leaves.sort((a, b) => a.name.localeCompare(b.name));

    let mdContent = `---
sidebar_position: 100
title: launch.json Properties Reference
---

# launch.json Properties Reference

This document provides a complete, flattened list of all properties supported in your \`.vscode/launch.json\` configuration for the **MCU-Debug** debug adapter.

### Understanding the Table

- **Property Name / Path:** The JSON key path of the configuration property. For nested structures (such as \`hostConfig\` or \`rttConfig\`), properties are flattened (e.g. \`hostConfig.enabled\`).
- **Type:** The expected data type(s) (e.g., \`string\`, \`boolean\`, \`number\`, \`array\`, or union types).
- **Request Mode:** Indicates whether the property applies to a \`"launch"\` request, an \`"attach"\` request, or \`"both"\`.
- **Default & Description:** The default value (if any) and a description of the property.

| Property Name / Path | Type | Request Mode | Default & Description |
| :--- | :--- | :--- | :--- |
`;

    function isEmptyDefault(value) {
        if (value === undefined || value === null) return true;
        if (value === "") return true;
        if (Array.isArray(value) && value.length === 0) return true;
        if (typeof value === "object" && Object.keys(value).length === 0) return true;
        return false;
    }

    function formatPath(pathStr) {
        const parts = pathStr.split(".");
        const formattedParts = parts.map((part, index) => {
            const indent = "&nbsp;".repeat(index * 2);
            return `${indent}${part}`;
        });
        return `<code>${formattedParts.join("<br/>")}</code>`;
    }

    for (const leaf of leaves) {
        const nameCol = formatPath(leaf.name);
        const typeCol = `\`${leaf.type}\``;
        const modeCol = getLaunchAttachBoth(leaf.name, leaf.raw);

        let descParts = [];
        if (!isEmptyDefault(leaf.default)) {
            const defaultStr = typeof leaf.default === "object" ? JSON.stringify(leaf.default) : String(leaf.default);
            const escapedDefaultStr = defaultStr.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\{/g, "\\{").replace(/\}/g, "\\}");
            descParts.push(`**Default:** \`${escapedDefaultStr}\``);
        }
        if (leaf.description) {
            const escapedDesc = leaf.description.trim().replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\{/g, "\\{").replace(/\}/g, "\\}");
            descParts.push(escapedDesc);
        }
        const descCol = descParts.join("<br/>").replace(/\|/g, "\\|").replace(/\n/g, " ");

        mdContent += `| ${nameCol} | ${typeCol} | ${modeCol} | ${descCol} |\n`;
    }

    fs.writeFileSync(MARKDOWN_PATH, mdContent);
    console.log(`Generated launch.json properties reference at: ${MARKDOWN_PATH}`);
}

updatePackageJson();
