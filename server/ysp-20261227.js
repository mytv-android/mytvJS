/* nanoTV-declaration
{
  "declarationVersion": 1,
  "manifest": {
    "id": "ysp-live",
    "name": "YSP Live v20261227",
    "version": "v20261227",
    "apiVersion": 3,
    "externalXMLTV": [
      "https://epg.zsdc.eu.org/t.xml.gz",
      "https://epg.pw/xmltv/epg_CN.xml.gz"
    ],
    "networkHosts": [
      ".cctv.cn",
      ".cctv.com",
      ".cctvpic.com",
      ".citvc.com",
      ".yangshipin.cn",
      ".cntv.cn",
      ".cntv.com",
      ".myqcloud.com",
      ".qqlive.com",
      ".gtimg.cn",
      ".smtcdns.net",
      ".smtcdns.com",
      ".tcdnlive.com",
      ".alicdn.com",
      ".alikunlun.com",
      ".wscdns.com",
      ".chinanetcenter.com",
      ".bdydns.com",
      ".ksyungslb.com",
      ".ks-cdn.com"
    ],
    "capabilities": [
      "http",
      "crypto",
      "storage",
      "scheduler",
      "media.hls"
    ]
  },
  "permissions": {
    "capabilities": [
      "http",
      "crypto",
      "storage",
      "scheduler",
      "media.hls"
    ],
    "networkHosts": [
      ".cctv.cn",
      ".cctv.com",
      ".cctvpic.com",
      ".citvc.com",
      ".yangshipin.cn",
      ".cntv.cn",
      ".cntv.com",
      ".myqcloud.com",
      ".qqlive.com",
      ".gtimg.cn",
      ".smtcdns.net",
      ".smtcdns.com",
      ".tcdnlive.com",
      ".alicdn.com",
      ".alikunlun.com",
      ".wscdns.com",
      ".chinanetcenter.com",
      ".bdydns.com",
      ".ksyungslb.com",
      ".ks-cdn.com"
    ],
    "credentialHosts": [
      ".cctv.cn",
      ".cctv.com",
      ".cctvpic.com",
      ".citvc.com",
      ".yangshipin.cn",
      ".cntv.cn",
      ".cntv.com",
      ".myqcloud.com",
      ".qqlive.com",
      ".gtimg.cn",
      ".smtcdns.net",
      ".smtcdns.com",
      ".tcdnlive.com",
      ".alicdn.com",
      ".alikunlun.com",
      ".wscdns.com",
      ".chinanetcenter.com",
      ".bdydns.com",
      ".ksyungslb.com",
      ".ks-cdn.com"
    ],
    "mediaHosts": [
      ".cctv.cn",
      ".cctv.com",
      ".cctvpic.com",
      ".citvc.com",
      ".yangshipin.cn",
      ".cntv.cn",
      ".cntv.com",
      ".myqcloud.com",
      ".qqlive.com",
      ".gtimg.cn",
      ".smtcdns.net",
      ".smtcdns.com",
      ".tcdnlive.com",
      ".alicdn.com",
      ".alikunlun.com",
      ".wscdns.com",
      ".chinanetcenter.com",
      ".bdydns.com",
      ".ksyungslb.com",
      ".ks-cdn.com"
    ],
    "mediaCredentialHosts": [
      ".cctv.cn",
      ".cctv.com",
      ".cctvpic.com",
      ".citvc.com",
      ".yangshipin.cn",
      ".cntv.cn",
      ".cntv.com",
      ".myqcloud.com",
      ".qqlive.com",
      ".gtimg.cn",
      ".smtcdns.net",
      ".smtcdns.com",
      ".tcdnlive.com",
      ".alicdn.com",
      ".alikunlun.com",
      ".wscdns.com",
      ".chinanetcenter.com",
      ".bdydns.com",
      ".ksyungslb.com",
      ".ks-cdn.com"
    ]
  },
  "configurationSchema": [],
  "stateSchemaVersion": 1,
  "lifecycle": {
    "prewarm": true
  },
  "requires": {
    "hostSDK": "2.2"
  }
}

*/
/*
 * 免责声明与使用说明
 *
 * 本脚本基于 YSP v9.5 Python 脚本改写。
 * 感谢 Gary's Club 提供原始脚本：https://t.me/garysclub
 * 本脚本仅供学习研究、功能验证与测试，请勿用于其他用途。
 *
 * NanoTV 宿主仅提供通用脚本运行环境与解析接口。
 * YSP 相关认证流程与协议算法由本脚本实现或引用，
 * 频道信息、频道列表及播放地址来自第三方服务。
 *
 * 原脚本及相关第三方内容的权利归各自权利人所有。
 * 使用本脚本不代表获得相关服务或内容的访问、播放或传播授权，
 * 请在取得必要授权并遵守第三方服务使用规则的前提下使用。
 */

/*
 * ===================================================================
 *  YSP Live —— 脚本导读
 * ===================================================================
 *
 * 脚本介绍（按出现顺序）
 *
 *   ① 服务入口    createYSPService      
 *   ② BK 协议     createBKProtocol      BK 签名（cKey / TEA）与直播解析，兜底来源
 *   ③ Device 协议 createDeviceProtocol  电视投屏设备协议（设备身份、注册、心跳、VDN 签名）
 *   ④ JCE 协议    createJCEProtocol     JCE/QMF 二进制协议（直播窗口与回看）
 *   ⑤ 频道表      createChannelTable    频道数据、别名、回看频道
 *
 *   ②～⑤ 是脚本内部模块，只给 ① 使用；宿主不会直接调用它们。
 *
 */
(function (g) {
    "use strict";

    // 设备身份模块选中模板后写入；BK 取流时作为 sysver（Android 版本），保证两处设备信息一致。
    var sharedDeviceRelease = "14";
    function androidRelease() {
        return sharedDeviceRelease;
    }

    /*
     * ① 服务入口。
     */

    // 注册：组装内部模块。
    g.nanoService = createYSPService({
        channels: createChannelTable(),
        bk: createBKProtocol(),
        device: createDeviceProtocol(),
        jce: createJCEProtocol(),
    });

    function createYSPService({ channels, bk, device, jce }) {
        // 允许访问的上游 / CDN 域名，须与声明块 networkHosts 一致。
        // prettier-ignore
        const HOSTS = [
            ".cctv.cn", ".cctv.com", ".cctvpic.com", ".citvc.com", ".yangshipin.cn", ".cntv.cn", ".cntv.com",
            ".myqcloud.com", ".qqlive.com", ".gtimg.cn", ".smtcdns.net", ".smtcdns.com", ".tcdnlive.com",
            ".alicdn.com", ".alikunlun.com", ".wscdns.com", ".chinanetcenter.com", ".bdydns.com", ".ksyungslb.com",
            ".ks-cdn.com",
        ];
        // 运行期状态：
        //   cache        resolveSource() 的解析结果，键 = 频道|来源|码率|时间窗
        //   pending      正在进行的解析，并发同键请求共用
        //   mediaCache   已开的媒体会话，键 = 频道|原始查询参数
        //   mediaSources 会话 ID → 来源，用于分发 mediaActivity
        //   jceCooldown  频道 → JCE 冷却截止时间（毫秒）
        //   deviceHealth 频道 → 设备线路冷却截止时间（epoch 秒）与原因，跨启动持久化
        const cache = new Map(),
            pending = new Map(),
            mediaCache = new Map(),
            mediaSources = new Map(),
            jceCooldown = new Map(),
            deviceHealth = new Map(),
            deviceIDs = Object.assign({}, device.liveIDs),
            mediaTokens = new Map(),
            MEDIA_TOKEN_TTL = 90000,
            LIVE_TIMESHIFT_HOLDBACK = 35,
            LIVE_TIMESHIFT_SPAN = 45,
            LIVE_TIMESHIFT_TTL = 12,
            // 设备线路（投屏协议）解析成功不等于流可用：CDN 上的清单可能整体打不开，而协议层
            // 每一步都成功（2026-12 的 CCTV6：VDN 签出的地址一律拖 17 秒才回 504）。所以解析后
            // 先探一次清单，不通就按频道停走设备线路一段时间，改走 liveinfo → BK。
            DEVICE_PROBE_TIMEOUT = 2, // 秒；探清单，正常 0.1～0.4 秒就回（实测 99% 在 0.8 秒内）
            DEVICE_DEAD_COOLDOWN = 300, // 秒；清单探活失败的冷却
            DEVICE_SOFT_COOLDOWN = 60, // 秒；探活超时类失败的首次冷却（4xx / 5xx 首次就是上一档）
            DEVICE_MEMORY = 1800, // 秒；上次冷却结束后这么久之内又失败才算“连续”，中途成功一次就从头数
            DEVICE_TWICE_COOLDOWN = 600, // 秒；接连第二次失败的冷却
            DEVICE_REPEAT_COOLDOWN = 1800, // 秒；接连三次以上，或两家 CDN 都打不开过这条流的冷却
            DEVICE_START_DEADLINE = 2.5, // 秒；设备线路独占等待的上限，到点还没好就并行起兜底，谁先成功用谁
            DEVICE_SWITCH_GRACE = 1, // 秒；换台取消上一个频道的解析后，新频道的期限补回被它占去的控制面间隔
            DEVICE_RECHECK_GAP = 60, // 秒；后台复核设备线路的最小间隔
            DEVICE_ERROR_COOLDOWN = 90, // 秒；协议层按频道失败的冷却
            DEVICE_VERIFY_TTL = 30, // 秒；刚探活过的地址在此期间内复用不再探
            DEVICE_RECHECK_DELAY = 10, // 秒；播放中探活超时后，隔这么久再确认一次
            DEVICE_RENEW_GAP = 15, // 秒；刚解析过（不论成败）的频道，这段时间内不重复解析
            DEVICE_RENEW_AHEAD = 120, // 秒；播放中的地址还剩这么多时间到期时，后台先换新地址
            DEVICE_RENEW_FRESH = 45, // 秒；地址是这么久内刚换的，续期时就不再换
            DEVICE_GRACE = 20, // 秒；拿不到新地址时旧地址的宽限期，过后再试
            PLAYING_WINDOW_MS = 45000, // 毫秒；清单重载间隔小于它就算“正在播放”
            WINDOW_RETRY_MS = 1500, // 毫秒；窗口来源失败用时不超过它才原地重试
            RELOAD_HURRY_MS = 1500, // 毫秒；两次 /live 重载间隔小于它，说明上一次没取成
            CONTROL_TIMEOUT = 6, // 秒；BK / liveinfo 在起播与续期关键路径上的单次超时
            deviceTriedAt = new Map(), // 频道 → 最近一次设备线路解析的起点（epoch 秒）
            lateDevice = new Map(), // 频道 → 兜底先胜出后才解析成功的设备线路结果（下次换回这个台直接用）
            DEVICE_URLS_KEY = "device-urls-v1"; // 跨重启存下来的设备线路地址
        let host,
            directoryTask = null,
            directoryRetryAt = 0,
            directoryLoggedAt = null,
            lastChannelId = "",
            activeChannelId = "", // 播放器最近请求的频道（/live 进来的）；换台时取消其它频道未完成的设备解析
            switchCancelAt = 0;

        // =================================================================
        //  宿主调用的接口：方法名由契约规定，右边是本脚本里的实现函数
        // =================================================================
        return {
            // 须与文件开头的声明块一致，宿主会校验。
            manifest: {
                id: "ysp-live",
                name: "YSP Live v20261227",
                version: "v20261227",
                apiVersion: 3,
                externalXMLTV: ["https://epg.zsdc.eu.org/t.xml.gz", "https://epg.pw/xmltv/epg_CN.xml.gz"],
                networkHosts: HOSTS,
                capabilities: ["http", "crypto", "storage", "scheduler", "media.hls"],
                excludes: [
                    "companion Node/WASM",
                    "Python 120-segment byte buffer (host rolling window instead)",
                    "seamless source upgrade",
                    "DRM license",
                    "verified 4K/8K decoding",
                ],
            },
            // 契约必需：channels、resolve；其余可选，本脚本都实现了。
            start: startService, //             启动时调用一次（载入设备身份、注册心跳）
            channels: listChannels, //          频道列表
            resolve: resolvePlayback, //        播放 / 回看解析
            mediaActivity: onMediaActivity, //  播放器活动通知
            prewarm: prewarmService, //         预热：提前建立设备会话（声明 lifecycle.prewarm）
            status: serviceStatus, //           诊断状态
            stop: stopService, //               停止时调用
            // 仅供测试。
            testing: Object.assign({}, bk.testing, {
                device: device.testing,
                jce: jce.testing,
                time,
                windowQuery,
                modules: { channels, bk, device, jce },
            }),
        };

        // 以下是函数声明（会被提升），上面的 return 可以直接引用它们。

        // ---- 生命周期 ----
        function startService(h) {
            host = h;
            lastChannelId = storedText("ysp-last-channel");
            loadDeviceHealth();
            loadDeviceUrls();
            device.start(h);
            jce.start(h);
            // 预热不等结果：设备会话（app/start → live/02）与频道目录并行准备，完成后再把
            // 上次看的台先解析好。以前首个频道要串行走完 app/start → cloud/get → heartbeat → live/02，
            // 冷启动 7～9 秒。
            prewarmWithRetry();
        }
        // 保存设备身份并清空所有缓存。
        function stopService(h) {
            if (host && host.scheduler && host.scheduler.cancel) host.scheduler.cancel("ysp-prewarm");
            persistDeviceHealth();
            device.stop();
            jce.stop();
            cache.clear();
            pending.clear();
            mediaCache.clear();
            mediaSources.clear();
            jceCooldown.clear();
            deviceTriedAt.clear();
        }
        function prewarmService() {
            return Promise.all([device.prewarm(), ensureDirectory()]);
        }
        // 预热失败（开机自启时网络常常还没就绪）每分钟补一次，最多 5 次。被网关限流
        // （HTTP 400）的不再自动重试：那要换设备身份，留给用户换台时按需重建。
        function prewarmWithRetry() {
            let attempts = 0;
            const run = () => {
                const task = prewarmService();
                task.then(
                    () => {
                        if (device.status().sessionActive) prefetchLastChannel();
                    },
                    () => {
                        const failure = device.status();
                        if (++attempts >= 5 || (failure.lastFailure && failure.lastFailure.gated)) return;
                        host.scheduler.every("ysp-prewarm", 60000, () => {
                            host.scheduler.cancel("ysp-prewarm");
                            if (!device.status().sessionActive) run();
                        });
                    },
                );
            };
            run();
        }
        // 记住最近成功解析的频道（跨重启持久化）。App 重新打开时播放器会自动续播上次的台。
        function rememberChannel(id) {
            if (!id || id === lastChannelId) return;
            lastChannelId = id;
            try {
                host.storage.set("ysp-last-channel", id);
            } catch (_) { }
        }
        // 换台：前一个频道还没完成的设备解析已经没人要了，取消它，把设备控制面的串行队列让给
        // 新频道——不取消的话新频道要排在它后面，常在 2.5 秒期限处落到兜底来源。
        function noteChannelSwitch(id) {
            if (!id || id === activeChannelId) return;
            activeChannelId = id;
            const cancelled = device.cancelResolves(id);
            if (cancelled) {
                switchCancelAt = host.now();
                host.log("DEVICE cancel on switch to=" + id + " pending=" + cancelled);
            }
        }
        // 预热完成后顺手把上次看的台解析好放进缓存：解析走的是和 /live 请求完全相同的路径
        // （同一个 pending、同样的起播期限与兜底），所以只有更快，不会更慢——首个 /live 回来时
        // 要么地址已经现成，要么直接共用这次解析，不再等 live/01 → VDN。
        function prefetchLastChannel() {
            const id = lastChannelId,
                channel = id && channels.find(id);
            if (!channel || pending.has(cacheKey(channel, "auto", {}, null))) return;
            // 播放器已经切到别的台了就别预取旧台了，白占设备控制面的队列。
            if (activeChannelId && activeChannelId !== id) return;
            const started = host.now();
            resolveSource(channel, {}).then(
                (r) =>
                    host.log(
                        "prefetch channel=" + id + " source=" + r.source + " " + Math.round(host.now() - started) + "ms",
                    ),
                (e) => {
                    if (!e.cancelled) host.log("prefetch channel=" + id + " failed " + describe(e));
                },
            );
        }
        function serviceStatus() {
            const cooling = [];
            for (const [id, item] of deviceHealth)
                if (item.until > host.now() / 1000) cooling.push({ channel: id, until: item.until, reason: item.reason });
            return Object.assign(device.status(), { deviceCooling: cooling });
        }

        function listChannels() {
            return channels.list.map((c) => ({
                id: c.id,
                name: c.name,
                group: c.group,
                logo: c.logo,
                tvgID: c.tvgID,
                definition: c.definition,
                quality: c.quality,
                catchup: channels.catchup.has(c.id),
                catchupWindow: channels.catchup.has(c.id) ? { maxLookbackSeconds: 604800 } : undefined,
                device: !!deviceIDs[c.id],
            }));
        }

        function onMediaActivity(event) {
            const context = mediaSources.get(event.sessionID);
            if (context?.source === "device") device.mediaActivity(event);
            if (event.kind === "reopenRequired") {
                if (context?.source === "JCE" && context.liveWindow) {
                    jceCooldown.set(context.channelID, host.now() + 300000);
                    for (const [key, value] of cache)
                        if (key.startsWith(context.channelID + "|") && value.result.liveWindow) cache.delete(key);
                    for (const key of mediaCache.keys()) if (key.startsWith(context.channelID + "|")) mediaCache.delete(key);
                } else if (context?.source === "JCE" || context?.source === "BK live") {
                    for (const [key, value] of cache)
                        if (key.startsWith(context.channelID + "|") && !value.result.liveWindow) cache.delete(key);
                    for (const key of mediaCache.keys()) if (key.startsWith(context.channelID + "|")) mediaCache.delete(key);
                }
            }
            if (event.kind === "closed") {
                if (context?.source === "JCE" && !context.liveWindow) {
                    for (const [key, value] of cache)
                        if (key.startsWith(context.channelID + "|") && !value.result.liveWindow) cache.delete(key);
                    for (const key of mediaCache.keys()) if (key.startsWith(context.channelID + "|")) mediaCache.delete(key);
                }
                mediaSources.delete(event.sessionID);
            }
        }

        // ---- 工具：回看时间参数解析 ----
        function error(message, status = 400) {
            const e = new Error(message);
            e.status = status;
            return e;
        }
        function time(value) {
            if (value === undefined || value === null || value === "") return null;
            const s = String(value).trim();
            if (/^\d{10}$/.test(s)) return Number(s);
            if (/^\d{13}$/.test(s)) return Math.floor(Number(s) / 1000);
            const compact = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?(Z)?$/i.exec(s);
            let normalized = s;
            if (compact) {
                const [, y, m, d, h, n, sec, z] = compact;
                normalized = y + "-" + m + "-" + d + "T" + h + ":" + n + ":" + (sec || "00") + (z ? "Z" : "+08:00");
            } else if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(s)) {
                normalized = s.replace(" ", "T");
                if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(s)) normalized += "+08:00";
            } else throw error("Invalid catchup time");
            const dateParts = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(normalized);
            if (
                !dateParts ||
                Number(dateParts[2]) < 1 ||
                Number(dateParts[2]) > 12 ||
                Number(dateParts[3]) < 1 ||
                Number(dateParts[3]) > new Date(Date.UTC(Number(dateParts[1]), Number(dateParts[2]), 0)).getUTCDate() ||
                Number(dateParts[4]) > 23 ||
                Number(dateParts[5]) > 59 ||
                Number(dateParts[6] || 0) > 59
            )
                throw error("Invalid calendar date");
            const n = Date.parse(normalized);
            if (!Number.isFinite(n)) throw error("Invalid catchup time");
            return Math.floor(n / 1000);
        }
        function windowQuery(q, now) {
            let a = q.start ?? q.utc ?? q.starttime,
                b = q.end ?? q.lutc ?? q.endtime;
            if (q.playseek) {
                const match = /^(\d{10,14}Z?)-(\d{10,14}Z?)$/i.exec(q.playseek);
                if (match) {
                    a = match[1];
                    b = match[2];
                } else a = q.playseek;
            }
            if (a === undefined && b === undefined) return null;
            const start = time(a);
            if (start === null) throw error("Catchup requires a start time");
            const end = b === undefined ? Math.max(start + 60, now) : time(b);
            if (
                !Number.isSafeInteger(start) ||
                !Number.isSafeInteger(end) ||
                start < 0 ||
                end <= start ||
                start > now ||
                end > now + 60
            )
                throw error("Catchup requires an ordered window");
            return { start, end };
        }
        // ---- 频道目录：JCE 25328 返回的 LiveID 覆盖内置表 ----
        async function ensureDirectory() {
            if (directoryTask) return directoryTask;
            if (directoryRetryAt > host.now()) return null;
            directoryTask = jce
                .directory()
                .then((dir) => {
                    const byStream = new Map(),
                        byPid = new Map(),
                        byName = new Map(),
                        norm = (v) =>
                            String(v || "")
                                .toLowerCase()
                                .replace(/[^a-z0-9一-龥]/g, "");
                    for (const item of dir.list) {
                        if (item.streamId) byStream.set(item.streamId, item);
                        if (item.pid) byPid.set(item.pid, item);
                        if (item.name) byName.set(norm(item.name), item);
                    }
                    let added = 0;
                    for (const channel of channels.list) {
                        let hit = byStream.get(channel.channelID) || byPid.get(channel.livePID);
                        if (!hit) {
                            // CCTV6 等频道表编号与 JCE 不一致，用台名/tvgID 兜底。
                            const key = norm(channel.tvgID || channel.name);
                            for (const [name, item] of byName) {
                                if (name && (name === key || name.startsWith(key) || key.startsWith(name))) {
                                    hit = item;
                                    break;
                                }
                            }
                        }
                        if (hit && hit.liveId && hit.cast !== false && deviceIDs[channel.id] !== hit.liveId) {
                            // 只有之前已有直播 ID 且变了，按旧 ID 记下的设备线路冷却才不再成立。内置表没有的
                            // 频道（CCTV6 等）第一次从目录补上 ID 不算变，不能清掉重启前存下的冷却。
                            const known = !!deviceIDs[channel.id];
                            deviceIDs[channel.id] = hit.liveId;
                            if (known) deviceHealth.delete(channel.id);
                            added++;
                        }
                    }
                    // 目录 6 小时才取一次；命中缓存时不重复记（否则每次解析一行，把有用的日志挤掉）。
                    if (dir.at !== directoryLoggedAt) {
                        directoryLoggedAt = dir.at;
                        host.log("JCE directory channels=" + dir.list.length + " deviceIDs=" + added);
                    }
                })
                .catch((e) => {
                    directoryRetryAt = host.now() + 60000;
                    host.log("JCE directory failed: " + String((e && e.message) || e).slice(0, 80));
                })
                .finally(() => {
                    directoryTask = null;
                });
            return directoryTask;
        }
        function deviceLiveId(channel) {
            return deviceIDs[channel.id] || "";
        }
        // BK 直播的 CDN 票据分两类：取清单的票据用过一次即失效，分片必须用另一张全新票据。
        // 这里维护每频道的“分片票据”，宿主拿它当 segmentBase 改写相对分片地址。
        async function mediaBaseFor(channel) {
            const now = host.now();
            const saved = mediaTokens.get(channel.id);
            if (saved && saved.until > now + 15000) return saved.url;
            const r = await bk.resolve(channel, 0);
            if (!r.ok) throw error(r.error, 502);
            mediaTokens.set(channel.id, { url: r.url, until: now + MEDIA_TOKEN_TTL });
            return r.url;
        }
        async function resolveBK(channel, playbacktime) {
            const r = await bk.resolve(channel, playbacktime);
            if (!r.ok) throw error(r.error, 502);
            const result = Object.assign({}, r, {
                source: "BK live",
                expiresAt: host.now() / 1000 + 300,
                resolutionVerified: false,
            });
            if (!playbacktime) {
                // 两类宿主都要：支持 segmentBase 的宿主用全新票据取分片；不支持的老版本宿主
                // 仍用清单票据，所以清单票据必须先在分片请求里“定型”。
                const warm = (r.candidates && r.candidates.length ? r.candidates : [r.url]).slice(0, 2);
                await Promise.all(
                    warm.map(function (candidate) {
                        return bk.prewarm(candidate, r.headers);
                    }),
                );
                result.segmentBase = await mediaBaseFor(channel);
            }
            return result;
        }
        // 回看走 bkliveinfo 的 playbacktime（绝对 Unix 秒），实测分片可取。
        async function resolveBKCatchup(channel, start) {
            const r = await bk.resolve(channel, start, CONTROL_TIMEOUT);
            if (!r.ok) throw error(r.error, 502);
            // 回看主路是 tlivecloud-playback-cdn；bktlivecloud 备路在当前链路上会截断。
            const candidates = (r.candidates || [])
                .slice()
                .sort((a, b) => (/bktlivecloud-playback-cdn/i.test(a) ? 1 : 0) - (/bktlivecloud-playback-cdn/i.test(b) ? 1 : 0));
            return Object.assign({}, r, {
                url: candidates[0] || r.url,
                candidates: candidates,
                source: "BK catchup",
                startedAt: host.now(),
                expiresAt: host.now() / 1000 + 300,
                liveWindow: { playlistSegments: 6, holdbackSegments: 0, minPollSeconds: 6 },
                resolutionVerified: false,
            });
        }
        // 直播票据（playbacktime=0）在 Android 平台会被直播 CDN 直接 403，同一张票据在
        // tlivecloud 时移窗口（playbacktime=now-N）却可用：返回约 5 个分片、落后直播约半分钟。
        // 直播因此改走“时移窗口 + 周期换窗”，宿主按 expiresAt 调 refresh 取下个窗口。
        async function resolveBKLive(channel) {
            const start = Math.floor(host.now() / 1000) - LIVE_TIMESHIFT_HOLDBACK;
            const r = await resolveBKCatchup(channel, start);
            r.source = "BK live";
            r.timeshift = true;
            r.window = { start: start, end: start + LIVE_TIMESHIFT_SPAN };
            r.expiresAt = host.now() / 1000 + LIVE_TIMESHIFT_TTL;
            return r;
        }
        // 官方 liveinfo 直播：与 BK 同一套 TVK 协议、同一时移窗口，只是主机不同。
        async function resolveLiveinfoCatchup(channel, start) {
            const r = await bk.resolveLiveinfo(channel, start, CONTROL_TIMEOUT);
            if (!r.ok) throw error(r.error, 502);
            const candidates = (r.candidates || [])
                .slice()
                .sort((a, b) => (/bktlivecloud-playback-cdn/i.test(a) ? 1 : 0) - (/bktlivecloud-playback-cdn/i.test(b) ? 1 : 0));
            return Object.assign({}, r, {
                url: candidates[0] || r.url,
                candidates: candidates,
                source: "liveinfo live",
                startedAt: host.now(),
                expiresAt: host.now() / 1000 + 300,
                liveWindow: { playlistSegments: 6, holdbackSegments: 0, minPollSeconds: 6 },
                resolutionVerified: false,
            });
        }
        async function resolveLiveinfoLive(channel) {
            const start = Math.floor(host.now() / 1000) - LIVE_TIMESHIFT_HOLDBACK;
            const r = await resolveLiveinfoCatchup(channel, start);
            r.timeshift = true;
            r.window = { start: start, end: start + LIVE_TIMESHIFT_SPAN };
            r.expiresAt = host.now() / 1000 + LIVE_TIMESHIFT_TTL;
            return r;
        }
        async function resolveJCELive(channel) {
            const now = Math.floor(host.now() / 1000),
                end = now + 900;
            const result = await jce.resolve(channel, now - 120, end);
            return Object.assign({}, result, {
                expiresAt: end - 60,
                liveWindow: { playlistSegments: 6, holdbackSegments: 1, minPollSeconds: 5 },
            });
        }
        // The host retries reanchoring on every poll; a failed refresh must not turn into a jacc call per poll.
        async function refreshJCELive(channel) {
            if ((jceCooldown.get(channel.id) || 0) > host.now()) throw error("JCE live window cooling down", 503);
            try {
                return await resolveJCELive(channel);
            } catch (e) {
                jceCooldown.set(channel.id, host.now() + 300000);
                host.log("JCE fallback channel=" + channel.id + " stage=refresh");
                throw e;
            }
        }
        // ---- 设备线路：健康度、探活与续用 ----
        // storage 一律回传 JSON 文本，对象也可能被再包一层字符串，两种形态都认。
        function storedJSON(key) {
            let value = host.storage.get(key);
            for (let i = 0; i < 2 && typeof value === "string"; i++) {
                try {
                    value = JSON.parse(value);
                } catch (_) {
                    break;
                }
            }
            return value && typeof value === "object" ? value : null;
        }
        function storedText(key) {
            let value = host.storage.get(key);
            for (let i = 0; i < 2 && typeof value === "string"; i++) {
                try {
                    value = JSON.parse(value);
                } catch (_) {
                    break;
                }
            }
            return typeof value === "string" ? value : "";
        }
        function loadDeviceHealth() {
            deviceHealth.clear();
            const saved = storedJSON("device-health-v1") || {},
                now = host.now() / 1000;
            for (const id of Object.keys(saved)) {
                const item = saved[id];
                if (!item || !(Number(item.until) > now)) continue;
                deviceHealth.set(id, {
                    until: Number(item.until),
                    reason: String(item.reason || "").slice(0, 80),
                    kind: item.kind === "error" ? "error" : "stream",
                    count: Number(item.count) || 1,
                    hosts: Array.isArray(item.hosts) ? item.hosts.filter((v) => typeof v === "string").slice(0, 4) : [],
                });
            }
        }
        function persistDeviceHealth() {
            const value = {},
                now = host.now() / 1000;
            for (const [id, item] of deviceHealth) if (item.until > now) value[id] = item;
            try {
                host.storage.set("device-health-v1", value);
            } catch (_) {
                // 冷却只是优化，存不下不影响播放。
            }
        }
        // ---- 设备线路地址跨重启复用 ----
        // 同一张投屏地址能用约 2 小时；App 被杀后重开、换台回到刚看过的台，直接用存下来的地址，
        // 第一次 /live 只需复核一次清单（地址失效就换新地址 / 换来源）。
        function loadDeviceUrls() {
            const saved = storedJSON(DEVICE_URLS_KEY) || {},
                now = host.now() / 1000;
            let restored = 0;
            for (const id of Object.keys(saved)) {
                const r = saved[id];
                if (!r || r.source !== "device" || typeof r.url !== "string" || !(Number(r.expiresAt) > now + 30)) continue;
                const channel = channels.find(id);
                if (!channel) continue;
                r.channel = { id: channel.id, name: channel.name };
                r.allowedHosts = HOSTS;
                r.credentialHosts = HOSTS;
                cache.set(cacheKey(channel, "auto", {}, null), { result: r, until: r.expiresAt + DEVICE_GRACE });
                restored++;
            }
            if (restored) host.log("DEVICE addresses restored=" + restored);
        }
        function saveDeviceUrl(channel, result) {
            if (!result || result.source !== "device") return;
            const saved = storedJSON(DEVICE_URLS_KEY) || {},
                now = host.now() / 1000;
            for (const id of Object.keys(saved))
                if (!saved[id] || !(Number(saved[id].expiresAt) > now + 30)) delete saved[id];
            saved[channel.id] = result;
            try {
                host.storage.set(DEVICE_URLS_KEY, saved);
            } catch (_) {
                // 存不下只是下次慢一点。
            }
        }
        function forgetDeviceUrl(channel) {
            const saved = storedJSON(DEVICE_URLS_KEY) || {};
            if (!saved[channel.id]) return;
            delete saved[channel.id];
            try {
                host.storage.set(DEVICE_URLS_KEY, saved);
            } catch (_) { }
        }
        function deviceCooling(channel) {
            const health = deviceHealth.get(channel.id);
            return health && health.until > host.now() / 1000 ? health : null;
        }
        // kind："stream" = 清单在 CDN 上打不开（按频道长期停用）；"error" = 协议层失败（多半是
        // 一时的，任何一个台后来解析成功就一并清除）。
        // 冷却时长：第一次超时类（soft）失败只冷却一小段——偶发慢响应也会这样；接连失败才拉长
        // （中途成功一次就从头数），两家 CDN 都打不开过同样按长期算。冷却管的是“什么时候再试”，
        // 起播走不走设备线路另由 deviceRemembered 决定。
        function markDeviceBad(channel, seconds, reason, kind = "stream", soft = false, cdn = "") {
            const now = host.now() / 1000,
                previous = deviceHealth.get(channel.id),
                recent = previous && previous.until > now - DEVICE_MEMORY,
                // count：这段时间内设备线路连续失败的次数；协议层失败不计，也不清零。
                count =
                    kind === "stream"
                        ? recent && previous.count
                            ? previous.count + 1
                            : 1
                        : recent && previous.count
                          ? previous.count
                          : 0,
                hosts = recent && previous.hosts ? previous.hosts.slice() : [];
            if (kind === "stream" && cdn && !hosts.includes(cdn)) hosts.push(cdn);
            if (kind === "stream" && (count >= 3 || hosts.length >= 2)) seconds = DEVICE_REPEAT_COOLDOWN;
            else if (kind === "stream" && count === 2) seconds = Math.max(seconds, DEVICE_TWICE_COOLDOWN);
            else if (soft) seconds = Math.min(seconds, DEVICE_SOFT_COOLDOWN);
            deviceHealth.set(channel.id, {
                until: Math.max(now + seconds, previous ? previous.until : 0),
                reason: String(reason).slice(0, 80),
                kind,
                count,
                hosts,
            });
            for (const [id, item] of deviceHealth) if (item.until <= now) deviceHealth.delete(id);
            persistDeviceHealth();
            forgetDeviceUrl(channel);
            host.log("DEVICE cooldown channel=" + channel.id + " " + Math.round(seconds) + "s reason=" + reason);
        }
        function hostOf(url) {
            const match = /^https?:\/\/([^/?#]+)/i.exec(String(url || ""));
            return match ? match[1].toLowerCase() : "";
        }
        // 近期在 CDN 上失败过、之后没有成功过（冷却中，或冷却结束不到 DEVICE_MEMORY）。
        function deviceRemembered(channel) {
            const health = deviceHealth.get(channel.id);
            return health && health.kind === "stream" && health.until > host.now() / 1000 - DEVICE_MEMORY ? health : null;
        }
        // 后台复核设备线路（限频，冷却期内不试）：成功会清掉记性，下一次起播就回到设备线路；
        // 失败照常记冷却。不占播放器的清单请求。
        function recheckDevice(channel, q) {
            const health = deviceHealth.get(channel.id),
                now = host.now() / 1000;
            if (!health || health.until > now || now - (deviceTriedAt.get(channel.id) || 0) < DEVICE_RECHECK_GAP) return;
            resolveDevice(channel, q.rate || "36p", deviceLiveId(channel))
                .then(() => host.log("DEVICE recovered channel=" + channel.id))
                .catch(() => {});
        }
        function clearDeviceBad(channel) {
            let changed = deviceHealth.delete(channel.id);
            for (const [id, item] of deviceHealth)
                if (item.kind === "error") {
                    deviceHealth.delete(id);
                    changed = true;
                }
            if (changed) persistDeviceHealth();
        }
        function describe(e) {
            return String((e && (e.message || e.reason)) || e || "")
                .replace(/https?:\/\/[^\s]+/g, "[URL]")
                .slice(0, 200);
        }
        // 探一次设备线路的清单：返回 null 表示可用，否则是失败原因。
        // “清单 HTTP 4xx”是地址已被 CDN 拒绝，“清单 HTTP 5xx”是源站报错——两者都秒回，算明确失败。
        // 超时（“清单请求…”）说不清：可能是坏线路，也可能只是 CDN 偶发慢响应（实测 3～17 秒）。
        async function probeDevice(result) {
            let response = null;
            try {
                response = await host.http.request({
                    url: result.url,
                    method: "GET",
                    headers: result.headers,
                    timeoutSeconds: DEVICE_PROBE_TIMEOUT,
                });
            } catch (_) {
                return "清单请求异常";
            }
            const status = Number(response && response.status);
            if (!response || response.ok === false || !(status >= 200 && status < 300))
                return status ? "清单 HTTP " + status : "清单请求失败(" + String((response && response.error) || "").slice(0, 24) + ")";
            return /#EXTM3U/.test(String(response.body)) ? null : "清单内容异常";
        }
        // “清单 HTTP 4xx”：地址被 CDN 拒；“清单 HTTP 5xx”：源站报错。两者都秒回，算明确失败。
        function rejected(reason) {
            return /^清单 HTTP 4\d\d/.test(String(reason || ""));
        }
        function definite(reason) {
            return /^清单 HTTP [45]\d\d/.test(String(reason || ""));
        }
        // 设备线路解析 + 清单探活；失败记入频道级冷却并抛错。
        async function resolveDevice(channel, rate, liveId) {
            deviceTriedAt.set(channel.id, host.now() / 1000);
            let result;
            try {
                result = await device.resolve(channel, rate, liveId);
            } catch (e) {
                // 换台取消不算失败：不记冷却也不动健康度。
                if (e.cancelled) throw e;
                // 设备会话整体的冷却由设备模块自己管，这里只记频道级：同一个台连着重试时，
                // 别每次都先赔上 1～3 个控制请求再去兜底。
                if (e.stage !== "device/cooldown") markDeviceBad(channel, DEVICE_ERROR_COOLDOWN, describe(e), "error");
                throw e;
            }
            const reason = await probeDevice(result);
            if (reason) {
                markDeviceBad(channel, DEVICE_DEAD_COOLDOWN, reason, "stream", !rejected(reason), hostOf(result.url));
                throw Object.assign(error("Device stream unavailable: " + reason, 502), { streamDead: true });
            }
            result.verifiedAt = host.now() / 1000;
            clearDeviceBad(channel);
            return result;
        }
        // 新地址（同一条流）落进缓存：补齐宿主要用的字段，顶掉旧地址的缓存项。
        function adoptDeviceResult(channel, key, next, previous) {
            next.channel = { id: channel.id, name: channel.name };
            next.allowedHosts = HOSTS;
            next.credentialHosts = HOSTS;
            if (previous) for (const [k, entry] of cache) if (entry.result === previous) cache.delete(k);
            cache.set(key, { result: next, until: next.expiresAt + DEVICE_GRACE });
            if (cache.size > 128) cache.delete(cache.keys().next().value);
            saveDeviceUrl(channel, next);
        }
        // 缓存里的设备线路地址过期、又拿不到新地址时：旧地址还通就续用一小段。控制面
        // （live/01、VDN）偶发失败不该把正在正常播放的流切到别的来源。
        async function keepDeviceAlive(channel, previous) {
            if (!previous || previous.source !== "device") return null;
            if (await probeDevice(previous)) return null;
            previous.expiresAt = host.now() / 1000 + DEVICE_GRACE;
            previous.verifiedAt = host.now() / 1000;
            return previous;
        }
        // 兜底来源：官方 liveinfo（卫视直播主路，1080p 约 3～4 Mbps）→ BK。
        // failure 是被替换掉的那一路的失败（或冷却说明），只进日志与诊断字段。
        async function resolveFallbackLive(channel, failure, from) {
            const info = {
                from,
                stage: (failure && failure.stage) || from,
                code: failure && failure.code != null ? failure.code : null,
                httpStatus: failure && failure.httpStatus != null ? failure.httpStatus : null,
                businessCode: failure && failure.businessCode != null ? failure.businessCode : null,
                reason: describe(failure),
            };
            if (from !== "liveinfo") {
                try {
                    const result = await withQuickRetry("LIVEINFO", channel, () => resolveLiveinfoLive(channel));
                    result.fallback = info;
                    return result;
                } catch (e) {
                    host.log("LIVEINFO fallback channel=" + channel.id + " " + describe(e));
                    info.liveinfo = describe(e);
                }
            }
            const result = await withQuickRetry("BK", channel, () => resolveBKLive(channel));
            result.fallback = info;
            return result;
        }
        // 时移窗口来源（liveinfo / BK）原地重试一次：失败得快（源站报错、连接被拒）才重试。
        // 换来源播放器要跳一下，能不换就不换；超时类失败已经拖了几秒，不再重试。
        async function withQuickRetry(label, channel, attempt) {
            for (let n = 0; ; n++) {
                const started = host.now();
                try {
                    return await attempt();
                } catch (e) {
                    if (n || host.now() - started > WINDOW_RETRY_MS) throw e;
                    host.log(label + " retry channel=" + channel.id + " " + describe(e));
                }
            }
        }
        // 这个频道正通过兜底来源播放：清单重载要接着来，且会话还开着。
        function playingFallback(channel, q) {
            const media = mediaCache.get(channel.id + "|" + JSON.stringify(q));
            return (
                !!media &&
                media.source !== "device" &&
                media.servedAt > host.now() - PLAYING_WINDOW_MS &&
                host.media.isOpen(media.sessionID)
            );
        }
        // 设备线路这次没成（协议层报错或清单探活不通）：新地址的清单都打不开时，旧地址是同一条流，
        // 不必再探；其它情况旧地址还通就续用一小段，否则走兜底来源。
        async function deviceFallback(channel, previous, failure) {
            if (!(failure && failure.streamDead)) {
                const kept = await keepDeviceAlive(channel, previous);
                if (kept) return kept;
            }
            host.log("DEVICE fallback channel=" + channel.id + " " + describe(failure));
            return await resolveFallbackLive(channel, failure, "device");
        }
        // auto 来源、走设备线路的频道：设备线路 → liveinfo → BK。
        async function resolveDeviceChannel(channel, q, saved) {
            // 已经在兜底来源上播着：这一轮播放不再回设备线路。中途换来源，分片序号和时间戳
            // 都对不上，播放器要跳一下；换台重开（重载间隔超过 PLAYING_WINDOW_MS）时再试。
            if (playingFallback(channel, q)) {
                recheckDevice(channel, q);
                return resolveFallbackLive(channel, { stage: "sticky", reason: "staying on fallback while playing" }, "device");
            }
            const late = lateDevice.get(channel.id);
            if (late && late.expiresAt > host.now() / 1000 + 5) {
                lateDevice.delete(channel.id);
                adoptDeviceResult(channel, cacheKey(channel, q.source || "auto", q, null), late, null);
                host.log("DEVICE late result reused channel=" + channel.id);
                return late;
            }
            const rate = q.rate || "36p",
                liveId = deviceLiveId(channel),
                previous = saved && saved.result.source === "device" ? saved.result : null,
                cooling = deviceCooling(channel),
                remembered = deviceRemembered(channel);
            if (!cooling && !remembered) {
                // 设备线路先独占等 DEVICE_START_DEADLINE 秒（顺利时 live/01 → VDN 约 1.9 秒）。
                // 到点还没好，就同时起兜底来源、谁先成功用谁：冷启动时设备会话还没建好（整条链路
                // 5 秒以上），晚高峰控制面偶发也慢，都不该干等到期限。换来源只发生在起播这一刻，
                // 之后由 sticky 保持；设备线路之后才成功或失败只影响健康度，不改变这次的结果。
                const attempt = resolveDevice(channel, rate, liveId).then(
                    (result) => ({ result }),
                    (e) => ({ error: e }),
                );
                // 换台取消上一个频道时，它刚发出的控制请求会按 1 秒间隔拖住新频道的 live/01；
                // 这段等待不是新频道自己的，期限补回来，否则新频道常在期限处落到 liveinfo。
                const bonus = host.now() - switchCancelAt < 300 ? DEVICE_SWITCH_GRACE * 1000 : 0;
                const first = await Promise.race([
                    attempt,
                    host.scheduler.sleep(DEVICE_START_DEADLINE * 1000 + bonus).then(() => null),
                ]);
                if (first && first.result) return first.result;
                // 换台取消：这个频道已经没人要了，别再为它起兜底或续用旧地址。
                if (first && first.error && first.error.cancelled) throw first.error;
                if (first) return await deviceFallback(channel, previous, first.error);
                // 旧地址还通就续用一小段（缓存的地址刚好过期、新地址还没换到时）。
                const kept = await keepDeviceAlive(channel, previous);
                if (kept) return kept;
                const failure = { stage: "deadline", reason: "device not ready in " + DEVICE_START_DEADLINE + "s" };
                const fallback = resolveFallbackLive(channel, failure, "device").then(
                    (result) => ({ result }),
                    (e) => ({ error: e }),
                );
                const deviceOk = attempt.then((o) => (o && o.result ? o : null));
                const raced = await Promise.race([deviceOk, fallback]);
                if (raced && raced.result) {
                    if (raced.result.source !== "device") {
                        host.log("DEVICE hedge channel=" + channel.id + " source=" + raced.result.source);
                        // 设备线路稍后才成功的，别白解析：留着下次换回这个台时直接用（进了缓存就中途换源，
                        // 会跳，所以只在这里候着，换台重开时才用）。
                        deviceOk.then((o) => {
                            if (o && o.result) lateDevice.set(channel.id, o.result);
                        });
                    }
                    return raced.result;
                }
                // 兜底先失败了：再等设备线路，赶不上就把错误抛出去。
                const late = await attempt;
                if (late && late.result) return late.result;
                if (late && late.error && late.error.cancelled) throw late.error;
                host.log("DEVICE fallback channel=" + channel.id + " " + describe((late && late.error) || raced.error));
                throw (late && late.error) || raced.error || error("Resolve failed", 502);
            }
            // 冷却中，或最近失败过：这里不等设备线路（坏线路一等就是几秒）。旧地址还通就续用一小段，
            // 保持播放连续；冷却结束后在后台复核，恢复了下次起播就用回去。
            const kept = await keepDeviceAlive(channel, previous);
            if (kept) return kept;
            recheckDevice(channel, q);
            host.log(
                "DEVICE fallback channel=" +
                    channel.id +
                    " " +
                    (cooling ? "cooling " + cooling.reason : "recent " + remembered.reason),
            );
            return await resolveFallbackLive(channel, cooling || remembered, "device");
        }
        // 设备线路地址在使用中复核（节流）。播放中途线路在 CDN 上失效时代理不会通知脚本，
        // 播放器只会带着同一个地址回到这里重试，所以每次 /live 重载顺带探一次。
        //   4xx / 5xx：秒回的明确失败，紧接着再探一次确认即可。
        //   超时：说不清（CDN 清单偶发慢响应，实测 3～17 秒）。起播时当场再探一次确认（起播要快，等不得）；
        //         播放中直接换地址（见下），换不到才隔 DEVICE_RECHECK_DELAY 再确认。
        // 不通就先换一张新地址（同一条流，换了不断流），换不到才改走兜底来源。
        // 同一地址的复核只跑一个：播放器中途放弃上一个请求再来时，两个请求共用同一次结果。
        async function revalidateDevice(channel, q, raw, inPlayback, hurried) {
            if (raw.checking) return raw.checking;
            const task = revalidateDeviceNow(channel, q, raw, inPlayback, hurried);
            raw.checking = task.finally(() => {
                raw.checking = null;
            });
            return raw.checking;
        }
        async function revalidateDeviceNow(channel, q, raw, inPlayback, hurried) {
            const now = host.now() / 1000;
            // hurried：播放器紧接着又来取清单，远不到正常的轮询间隔——上一次多半没取成，不等复核周期。
            const due = raw.recheckAt ? now >= raw.recheckAt : hurried || !(Number(raw.verifiedAt) > now - DEVICE_VERIFY_TTL);
            if (!due) return raw;
            const ok = () => {
                raw.verifiedAt = host.now() / 1000;
                raw.recheckAt = 0;
                raw.rechecks = 0;
                return raw;
            };
            let reason = await probeDevice(raw);
            // 明确失败（4xx / 5xx）紧接着再确认一次，排除单次抖动。
            if (definite(reason)) reason = (await probeDevice(raw)) || null;
            if (!reason) return ok();
            // soft：不是被拒，冷却先按短的记；slow：超时类，说不清线路坏还是偶发慢响应。
            const soft = !rejected(reason),
                slow = !definite(reason);
            raw.rechecks = (raw.rechecks || 0) + 1;
            host.log("DEVICE recheck failed channel=" + channel.id + " " + reason + " (" + raw.rechecks + ")");
            if (!inPlayback && slow) {
                // 起播时一次超时多半是 CDN 偶发慢响应，再探一次确认，不急着放弃高码率线路。
                const again = await probeDevice(raw);
                if (!again) return ok();
                reason = again;
            }
            // 先换一张新地址：还是同一条流，换了不断流——CDN 不应答时换地址往往就好了，而播放器的
            // 清单请求正卡在这里，等它超时再由代理续期要多等 30 秒。换地址不换流，偶尔白换一次也无妨。
            // 刚解析过（不论成败）的频道不重复解析；起播时的超时类失败不换（换不到还得等，起播等不起）。
            if ((!soft || inPlayback) && host.now() / 1000 - (deviceTriedAt.get(channel.id) || 0) >= DEVICE_RENEW_GAP) {
                try {
                    const next = await resolveDevice(channel, q.rate || "36p", deviceLiveId(channel));
                    adoptDeviceResult(channel, cacheKey(channel, q.source || "auto", q, null), next, raw);
                    host.log("DEVICE address renewed channel=" + channel.id + " after " + reason);
                    return next;
                } catch (e) {
                    if (e.cancelled) throw e;
                    host.log("DEVICE renew failed channel=" + channel.id + " " + describe(e));
                }
            }
            if (inPlayback && slow && raw.rechecks < 2) {
                // 播放中、超时类、又没换成地址：说不清线路坏还是偶发慢响应，先不动来源，隔一会儿再确认。
                raw.recheckAt = host.now() / 1000 + DEVICE_RECHECK_DELAY;
                return raw;
            }
            const demote = () => {
                markDeviceBad(channel, DEVICE_DEAD_COOLDOWN, reason, "stream", soft, hostOf(raw.url));
                for (const [key, entry] of cache) if (entry.result === raw) cache.delete(key);
            };
            // 兜底来源也拿不到：多半是本机断网而不是线路坏了。此时不动设备线路，稍后再复核。
            let next;
            try {
                next = await resolveSource(channel, Object.assign({}, q, { source: "fallback" }));
            } catch (e) {
                if (!soft) throw e;
                raw.verifiedAt = host.now() / 1000;
                raw.recheckAt = 0;
                raw.rechecks = 0;
                return raw;
            }
            demote();
            return next;
        }
        // 设备线路会话的续期（current 是会话正在用的那份解析结果）。拿到新地址就同步进缓存，
        // 之后 /live 重载直接复用本会话；拿不到也不打断还在正常播放的流：旧地址通常仍可用，
        // 给一小段宽限期让代理稍后再试。旧地址若也已被 CDN 拒绝，代理会在同一个请求里再调一次
        // refresh，仍不行才报错，播放器重试回到 resolve 时由 revalidateDevice 换地址或换来源。
        async function refreshDevice(channel, q, current) {
            const key = cacheKey(channel, q.source || "auto", q, null),
                ready = cache.get(key),
                now = host.now() / 1000;
            // 后台（renewEarly）已经换好新地址：直接用，不用再解析。
            if (ready && ready.result !== current && ready.result.source === "device" && ready.until > now && ready.result.expiresAt > now + 30)
                return ready.result;
            // 地址是刚换的、CDN 也还接受：这次失败的是播放器先前放弃的那个请求里的旧地址，不必再换。
            // （CDN 一时不应答时，播放器的几次重试会在代理里排着队，先后各自超时、各自来续期。）
            if (Number(current.verifiedAt) > now - DEVICE_RENEW_FRESH && !(await probeDevice(current))) {
                current.expiresAt = Math.max(current.expiresAt, host.now() / 1000 + DEVICE_GRACE);
                return current;
            }
            try {
                // 频道还在冷却，或刚刚才解析过（多半也是排队的请求触发的）：不再试，直接宽限。
                const cooling = deviceCooling(channel);
                if (cooling) throw error("cooling: " + cooling.reason, 503);
                if (host.now() / 1000 - (deviceTriedAt.get(channel.id) || 0) < DEVICE_RENEW_GAP) throw error("just tried", 503);
                const next = await resolveDevice(channel, q.rate || "36p", deviceLiveId(channel));
                adoptDeviceResult(channel, key, next, current);
                return next;
            } catch (e) {
                // 地址不变，缓存与代理两边的有效期一起宽限一小段。这里不探旧地址（坏线路要等
                // 探活超时，会拖住正在等清单的播放器）：代理接着取一次清单，通不通当场就知道。
                current.expiresAt = host.now() / 1000 + DEVICE_GRACE;
                const entry = cache.get(key);
                if (entry && entry.result === current) entry.until = current.expiresAt + DEVICE_GRACE;
                // 下一次 /live 重载立刻复核旧地址：它若也已被拒，要尽快换来源，而不是等满 30 秒。
                current.verifiedAt = 0;
                current.recheckAt = 0;
                if (!e.cancelled) host.log("DEVICE refresh deferred channel=" + channel.id + " " + describe(e));
                return current;
            }
        }
        // 播放中的设备线路地址还剩不到 DEVICE_RENEW_AHEAD 就在后台换新地址，不占这次重载。
        // 换好后的下一次 /live 重载直接用新地址开新会话——同一条流，不断流。失败就留给到期时
        // 的常规路径（renewEarly 之后的重载会再试，间隔不少于 DEVICE_RENEW_GAP）。
        function renewEarly(channel, media, q) {
            const raw = media.current,
                now = host.now() / 1000,
                left = raw.expiresAt - now;
            if (
                media.renewing ||
                left > DEVICE_RENEW_AHEAD ||
                left <= 5 ||
                now - (deviceTriedAt.get(channel.id) || 0) < DEVICE_RENEW_GAP ||
                deviceCooling(channel) ||
                deviceRemembered(channel)
            )
                return;
            media.renewing = true;
            resolveDevice(channel, q.rate || "36p", deviceLiveId(channel))
                .then((next) => {
                    if (media.current !== raw) return;
                    adoptDeviceResult(channel, cacheKey(channel, q.source || "auto", q, null), next, raw);
                    media.current = next;
                    host.log("DEVICE address renewed in background channel=" + channel.id);
                })
                .catch((e) => {
                    if (!e.cancelled)
                        host.log("DEVICE background renew deferred channel=" + channel.id + " " + describe(e));
                })
                .finally(() => {
                    media.renewing = false;
                });
        }
        // 时移 / 回看窗口的续期：同一个接口再试一次（见 withQuickRetry）。还不行就报错，由播放器
        // 重试回到 resolve 去换来源——换来源要换整套票据（BK 还要换分片票据），只有那条路径齐全。
        // 续期在清单刷新的关键路径上，窗口只剩几秒余量，不能等到默认的 15 秒超时。
        async function refreshWindow(channel, raw, elapsed) {
            const next = await withQuickRetry("WINDOW", channel, () =>
                raw.source === "liveinfo live"
                    ? resolveLiveinfoCatchup(channel, raw.window.start + elapsed())
                    : resolveBKCatchup(channel, raw.window.start + elapsed()),
            );
            next.liveWindow = raw.liveWindow;
            next.window = raw.window;
            if (raw.timeshift) {
                next.source = raw.source;
                next.timeshift = true;
                next.expiresAt = host.now() / 1000 + LIVE_TIMESHIFT_TTL;
            }
            return next;
        }
        function cacheKey(channel, source, q, window) {
            return (
                channel.id +
                "|" +
                source +
                "|" +
                (q.rate || "36p") +
                "|" +
                (window ? window.start + ":" + window.end : "live")
            );
        }
        // ---- 来源选择 + 结果缓存 ----
        async function resolveSource(channel, q, force = false) {
            const source = q.source || "auto";
            if (!["auto", "device", "bk", "jce", "fallback"].includes(source)) throw error("Unknown source");
            // 内置表已有投屏 LiveID 的频道不必等频道目录：冷启动时目录请求要 0.3～3 秒。
            if (!deviceIDs[channel.id]) await ensureDirectory();
            const window = windowQuery(q, Math.floor(host.now() / 1000));
            if (window && !channels.catchup.has(channel.id)) throw error("Catchup is unavailable for this channel", 422);
            if (window && source === "device") throw error("Catchup requires the BK source", 422);
            const key = cacheKey(channel, source, q, window);
            const saved = cache.get(key),
                now = host.now() / 1000;
            // 设备线路的结果比 expiresAt 多留一小段（DEVICE_GRACE）：让代理在取清单时触发续期，
            // 续期结果会回写缓存；否则每到一次期，/live 重载和代理续期里都会各解析一遍。
            if (!force && saved && saved.until > now && (saved.result.source === "device" || saved.result.expiresAt > now + 5))
                return saved.result;
            if (pending.has(key)) return pending.get(key);
            if (pending.size >= 8) throw error("Resolver concurrency limit reached", 503);
            const task = (async () => {
                let result;
                if (window) {
                    if (!channels.catchup.has(channel.id)) throw error("Catchup is unavailable for this channel", 422);
                    result = await resolveBKCatchup(channel, window.start);
                } else if (source === "jce")
                    result = await withQuickRetry("LIVEINFO", channel, () => resolveLiveinfoLive(channel));
                else if (source === "bk") result = await withQuickRetry("BK", channel, () => resolveBKLive(channel));
                else if (source === "fallback") result = await resolveFallbackLive(channel, {}, "device");
                else if (source === "device") result = await resolveDevice(channel, q.rate || "36p", deviceLiveId(channel));
                else if (deviceLiveId(channel)) result = await resolveDeviceChannel(channel, q, saved);
                else {
                    // 官方 liveinfo 是卫视直播主路；改走它是因为 JCE 直播通道已死（返回码 0、无地址）。
                    try {
                        result = await withQuickRetry("LIVEINFO", channel, () => resolveLiveinfoLive(channel));
                    } catch (e) {
                        host.log("LIVEINFO fallback channel=" + channel.id + " " + describe(e));
                        result = await resolveFallbackLive(channel, e, "liveinfo");
                    }
                }
                if (window) result.window = window;
                result.channel = { id: channel.id, name: channel.name };
                result.allowedHosts = HOSTS;
                // These CDN domains are explicitly part of this source's signed playback context.
                result.credentialHosts = HOSTS;
                cache.set(key, {
                    result,
                    until: result.expiresAt + (result.source === "device" ? DEVICE_GRACE : 0),
                });
                if (cache.size > 128) cache.delete(cache.keys().next().value);
                if (result.source === "device") saveDeviceUrl(channel, result);
                return result;
            })().finally(() => pending.delete(key));
            pending.set(key, task);
            return task;
        }
        // ---- resolve：播放 / 回看解析 ----
        async function resolvePlayback(request, h) {
            const channel = channels.find(request.channelID);
            if (!channel) throw error("Unknown channel", 404);
            noteChannelSwitch(channel.id);
            const q = request.query || {};
            let raw = await resolveSource(channel, q);
            const key = channel.id + "|" + JSON.stringify(q);
            let media = mediaCache.get(key);
            const bindingOf = (value) =>
                JSON.stringify({ url: value.url, headers: value.headers, source: value.source });
            const reusable = () =>
                media && h.media.isOpen(media.sessionID) && media.expiresAt > h.now() / 1000 && media.binding === bindingOf(raw);
            // 正在播放：这个地址刚才还在发给同一个播放器。会话每 90 秒换一个，所以不能只看会话能否复用。
            const playing = () =>
                !!media && media.binding === bindingOf(raw) && h.now() - media.servedAt < PLAYING_WINDOW_MS;
            // 会话已经不在、缓存的设备线路地址也过了期（换走又换回）：先在这里换新地址，走解析
            // 路径的续用 / 兜底逻辑；会话还在就原样交给代理，由它在取清单时续期。
            if (raw.source === "device" && !reusable() && raw.expiresAt <= h.now() / 1000 + 5)
                raw = await resolveSource(channel, q, true);
            if (raw.source === "device") {
                const hurried = !!media && media.binding === bindingOf(raw) && h.now() - media.servedAt < RELOAD_HURRY_MS;
                raw = await revalidateDevice(channel, q, raw, playing(), hurried);
            }
            const binding = bindingOf(raw);
            // 会话续期换了地址就回写 media.binding / media.current：之后 /live 重载仍复用本会话，
            // 后台换地址（renewEarly）也以 media.current 为准。
            if (!reusable()) {
                const options = {
                    channelID: channel.id,
                    manifestURL: raw.url,
                    headers: raw.headers,
                    allowedHosts: HOSTS,
                    credentialHosts: HOSTS,
                    expiresAt: raw.expiresAt,
                    refresh: async () => {
                        let next;
                        if (raw.liveWindow && (raw.source === "BK catchup" || raw.timeshift)) {
                            // 窗口随播放时间前移，保持分片序列号连续；直播时移窗口同时续期。
                            next = await refreshWindow(
                                channel,
                                raw,
                                () => Math.max(0, Math.floor((h.now() - raw.startedAt) / 1000)),
                            );
                        } else if (raw.liveWindow) next = await refreshJCELive(channel);
                        else if (raw.source === "device") next = await refreshDevice(channel, q, media.current || raw);
                        else
                            next = await resolveSource(
                                channel,
                                Object.assign({}, q, { source: raw.source === "BK live" ? "bk" : "jce" }),
                                true,
                            );
                        if (next.source !== raw.source) throw error("Source changed; resolve a new media session", 409);
                        if (raw.source === "device") {
                            media.binding = bindingOf(next);
                            media.current = next;
                        }
                        const update = Object.assign({}, next, { manifestURL: next.url });
                        if (!raw.liveWindow) {
                            update.manifestURLs = next.candidates;
                            if (next.source === "BK live" || next.source === "JCE") update.validateFirstSegment = true;
                        }
                        if (!raw.liveWindow && next.source === "BK live") {
                            try {
                                update.segmentBase = await mediaBaseFor(channel);
                            } catch (_) { }
                        }
                        return update;
                    },
                };
                if (raw.liveWindow) options.liveWindow = raw.liveWindow;
                else {
                    options.manifestURLs = raw.candidates;
                    if (raw.source === "BK live" || raw.source === "JCE") options.validateFirstSegment = true;
                }
                if (!raw.liveWindow && raw.source === "BK live") {
                    try {
                        options.segmentBase = await mediaBaseFor(channel);
                    } catch (_) {
                        if (raw.segmentBase) options.segmentBase = raw.segmentBase;
                    }
                }
                const opened = h.media.openHLS(options);
                mediaSources.set(opened.sessionID, {
                    source: raw.source,
                    channelID: channel.id,
                    liveWindow: !!raw.liveWindow,
                });
                media = Object.assign(opened, { expiresAt: h.now() / 1000 + 90, binding, source: raw.source });
                media.current = raw;
                mediaCache.set(key, media);
                if (mediaCache.size > 32) {
                    const oldest = mediaCache.keys().next().value;
                    mediaCache.delete(oldest);
                }
            }
            media.servedAt = h.now();
            rememberChannel(channel.id);
            if (raw.source === "device") renewEarly(channel, media, q);
            const result = Object.assign({}, raw, media, {
                expiresAt: raw.expiresAt,
                resolvedAt: new Date(h.now()).toISOString(),
            });
            delete result.binding;
            delete result.servedAt;
            delete result.current;
            delete result.checking;
            return result;
        }

    }

    /*
     * ② BK 协议 createBKProtocol() —— 脚本内部模块
     * 签名算法改编自 ysp-live-v9.5.py。
     */
    function createBKProtocol() {
        // ---- BK 协议常量（Android 客户端 com.cctv.yangshipin.app.androidp）----
        // cKey 的 TEA 密钥由该 APK 的 vsKey 派生，同一平台恒定；请求参数按 Android 客户端协议取值。
        var PLATFORM = 4330303;
        var APP_VERSION = "V8.26.1034.0171";
        var APP_VER_CODE = "305080";
        var SDTFROM = "v5028";
        var PACKAGE = "com.cctv.yangshipin.app.androidp";
        var TEA_KEY = fromHex("05037514a136fbb2a10b494499d549db");
        var KEY_XOR = [132, 46, 237, 8, 240, 102, 230, 234, 72, 180, 202, 169, 145, 237, 111, 243];
        var PLAYBACK_HEADERS = { "User-Agent": "qqlive", "Referer": "https://live.cctv.cn/" };
        // 官方直播接口 liveinfo 与 BK 备用接口 bkliveinfo 是同一套 cKey 协议，只有主机名不同。
        // JCE 直播通道已死（jacc 对所有频道返回空地址），卫视的直播主路改用 liveinfo。
        var LIVEINFO_HOST = "https://liveinfo.ysp.cctv.cn/?";
        var BK_HOST = "https://bkliveinfo.ysp.cctv.cn/?";

        // ---- 字节工具 ----
        function fromHex(hex) {
            if (typeof hex !== "string" || hex.length % 2 || !/^[0-9a-f]*$/i.test(hex)) {
                throw new Error("Invalid hexadecimal bytes");
            }
            var result = [];
            for (var i = 0; i < hex.length; i += 2) result.push(parseInt(hex.slice(i, i + 2), 16));
            return result;
        }
        function toHex(bytes) {
            return bytes
                .map(function (byte) {
                    return (byte < 16 ? "0" : "") + byte.toString(16);
                })
                .join("");
        }
        function utf8(value) {
            var encoded = encodeURIComponent(String(value));
            var result = [];
            for (var i = 0; i < encoded.length; i++) {
                if (encoded[i] === "%") {
                    result.push(parseInt(encoded.slice(i + 1, i + 3), 16));
                    i += 2;
                } else result.push(encoded.charCodeAt(i));
            }
            return result;
        }
        function u32(value) {
            return value >>> 0;
        }
        function uint32(bytes, offset) {
            return u32((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]);
        }
        function be32(value) {
            value = u32(value);
            return [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
        }
        function lp(value) {
            var bytes = typeof value === "string" ? utf8(value) : value;
            if (bytes.length > 65535) throw new Error("Signature field too long");
            return [bytes.length >>> 8, bytes.length & 255].concat(bytes);
        }
        // ---- cKey 签名：TEA 加密 + 校验和（guard → createCKey）----
        function checksum(bytes) {
            var value = 0;
            for (var i = 0; i < bytes.length; i++) value = (131 * value + bytes[i]) & 0x7fffffff;
            return value;
        }
        function teaBlock(block, key) {
            if (block.length !== 8 || key.length !== 16) throw new Error("Invalid TEA block/key size");
            var y = uint32(block, 0),
                z = uint32(block, 4),
                sum = 0;
            var k = [uint32(key, 0), uint32(key, 4), uint32(key, 8), uint32(key, 12)];
            for (var round = 0; round < 16; round++) {
                sum = u32(sum + 0x9e3779b9);
                y = u32(y + u32(u32(u32(z << 4) + k[0]) ^ u32(z + sum) ^ u32((z >>> 5) + k[1])));
                z = u32(z + u32(u32(u32(y << 4) + k[2]) ^ u32(y + sum) ^ u32((y >>> 5) + k[3])));
            }
            return be32(y).concat(be32(z));
        }
        function xorBytes(a, b) {
            return a.map(function (byte, i) {
                return byte ^ b[i];
            });
        }
        function teaPacket(data, key, randomBytes) {
            var pad = (8 - ((data.length + 10) % 8)) % 8;
            var plain = [(randomBytes(1)[0] & 248) | pad].concat(
                randomBytes(pad),
                randomBytes(2),
                data,
                [0, 0, 0, 0, 0, 0, 0],
            );
            var output = [],
                previousPlain = [0, 0, 0, 0, 0, 0, 0, 0],
                previousCipher = previousPlain.slice();
            for (var offset = 0; offset < plain.length; offset += 8) {
                var mixed = xorBytes(plain.slice(offset, offset + 8), previousCipher);
                var cipher = xorBytes(teaBlock(mixed, key), previousPlain);
                output = output.concat(cipher);
                previousPlain = mixed;
                previousCipher = cipher;
            }
            return output;
        }
        function base64(bytes) {
            var alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
            var output = "";
            for (var i = 0; i < bytes.length; i += 3) {
                var a = bytes[i],
                    b = bytes[i + 1],
                    c = bytes[i + 2];
                output += alphabet[a >>> 2];
                output += alphabet[((a & 3) << 4) | (b === undefined ? 0 : b >>> 4)];
                output += b === undefined ? "=" : alphabet[((b & 15) << 2) | (c === undefined ? 0 : c >>> 6)];
                output += c === undefined ? "=" : alphabet[c & 63];
            }
            return output;
        }
        // CKeyFacade.getfd：去掉首字符后逐位加 '1' + 2i，"v5028" → "fcgo"。
        function getfd(value) {
            if (value.length <= 2) return "-1";
            var out = "";
            for (var i = 1; i < value.length; i++) {
                out += String.fromCharCode(value.charCodeAt(i) + 49 + (i - 1) * 2);
            }
            return out;
        }
        // Android cKey 请求体：24 字节头 + 51 个 u8 长度前缀字段（与 iOS 的 2 字节长度不同）。
        // guid 不进 body；guard 位实测服务端不校验，原生在拿不到 guard 时也写 "error"。
        function androidBody(channelID, timestamp, bsGuid) {
            var fields = [],
                i;
            for (i = 0; i <= 50; i++) fields[i] = [];
            fields[1] = utf8(getfd(SDTFROM));
            fields[5] = utf8(APP_VERSION);
            fields[7] = utf8(String(channelID));
            fields[9] = utf8(bsGuid);
            fields[13] = [0, 0, 0, 0, 0, 0, 0];
            fields[22] = utf8("error");
            fields[38] = utf8("00");
            fields[40] = utf8("009DF0A7");
            fields[42] = utf8("ckey.4.2.2.5");
            fields[44] = utf8(PACKAGE);
            fields[46] = utf8(String(PLATFORM));
            var body = fromHex("00000042").concat(
                be32(3),
                be32(0x6d696e67),
                be32(PLATFORM),
                be32(0x4f46ff0f),
                be32(timestamp),
            );
            for (i = 0; i < fields.length; i++) body = body.concat([fields[i].length], fields[i]);
            return body;
        }
        function createCKey(channelID, timestamp, randomBytes) {
            var guid = toHex(randomBytes(8));
            var bsGuid = toHex(randomBytes(8));
            var record = lp(androidBody(String(channelID), timestamp, bsGuid));
            var encrypted = teaPacket(record, TEA_KEY, randomBytes).concat(be32(checksum(record)));
            encrypted = encrypted.map(function (byte, index) {
                return byte ^ KEY_XOR[index & 15];
            });
            var uuid = randomBytes(16);
            uuid[6] = (uuid[6] & 15) | 64;
            uuid[8] = (uuid[8] & 63) | 128;
            return {
                cKey: "--01" + base64(encrypted).replace(/\+/g, "_").replace(/\//g, "-").replace(/=+$/, ""),
                guid: guid,
                ts: timestamp,
                flowId: toHex(uuid).toUpperCase() + "_" + PLATFORM,
            };
        }
        // ---- 请求构造与网络（直接用宿主底层 native.http / native.randomHex）----
        function nativeRandomBytes(count) {
            if (count === 0) return [];
            var hex = native.randomHex(count);
            if (typeof hex !== "string" || hex.length !== count * 2) throw new Error("宿主随机数长度不正确");
            return fromHex(hex);
        }
        function formEncode(value) {
            return encodeURIComponent(String(value))
                .replace(/[!'()*]/g, function (char) {
                    return "%" + char.charCodeAt(0).toString(16).toUpperCase();
                })
                .replace(/%20/g, "+");
        }
        function queryString(values) {
            return Object.keys(values)
                .map(function (key) {
                    return formEncode(key) + "=" + formEncode(values[key]);
                })
                .join("&");
        }
        function upstreamRequest(channel, playbacktime, hostBase, timeoutSeconds) {
            var key = createCKey(channel.channelID, Math.floor(Date.now() / 1000), nativeRandomBytes);
            var values = {
                atime: "120",
                livepid: channel.livePID,
                cnlid: channel.channelID,
                appVer: APP_VERSION,
                app_version: APP_VER_CODE,
                caplv: "1",
                cmd: "2",
                defn: channel.definition,
                device: "Android",
                encryptVer: "4.2",
                getpreviewinfo: "0",
                hevclv: "0",
                lang: "zh-Hans_CN",
                livequeue: "0",
                logintype: "1",
                nettype: "1",
                newnettype: "1",
                newplatform: String(PLATFORM),
                platform: String(PLATFORM),
                sdtfrom: SDTFROM,
                spacode: "23",
                spaudio: "1",
                spdemuxer: "3",
                spdrm: "2",
                spdynamicrange: "1",
                spflv: "1",
                spflvaudio: "1",
                sphdrfps: "60",
                sphttps: "1",
                spvcode: base64(utf8("1(60:1080);2(60:1080)")),
                spvideo: "4",
                stream: "1",
                system: "2",
                sysver: androidRelease(),
                uhd_flag: "0",
                cKey: key.cKey,
                guid: key.guid,
                fntick: String(key.ts),
                flowid: key.flowId,
                playbacktime: String(playbacktime || 0),
            };
            return {
                url: hostBase + queryString(values),
                method: "GET",
                headers: { "User-Agent": "qqlive", "Accept": "application/json" },
                timeoutSeconds: timeoutSeconds || 15,
            };
        }
        function sanitizedDiagnostic(value) {
            return String(value || "源站网络请求失败")
                .replace(/https?:\/\/[^\s"'<>]+/gi, function (url) {
                    var authority = /^https?:\/\/[^\/?#]+/i.exec(url);
                    return authority ? authority[0] + "/[redacted]" : "[redacted-url]";
                })
                .replace(/\b(cKey|flowid|APPSIGN|token|sig|signature)\s*[=:]\s*[^\s,;]+/gi, "$1=[redacted]")
                .replace(/[\u0000-\u001f\u007f]+/g, " ")
                .slice(0, 400);
        }
        function http(request) {
            return new Promise(function (resolve, reject) {
                try {
                    native.http(JSON.stringify(request), function (responseJSON) {
                        var response;
                        try {
                            response = JSON.parse(responseJSON);
                        } catch (_) {
                            reject(new Error("宿主返回了无效网络响应"));
                            return;
                        }
                        if (!response || typeof response !== "object") {
                            reject(new Error("宿主返回了无效网络响应"));
                            return;
                        }
                        if (!response.ok) {
                            reject(new Error(sanitizedDiagnostic(response.error)));
                            return;
                        }
                        resolve(response);
                    });
                } catch (error) {
                    reject(new Error(sanitizedDiagnostic(error.message || error)));
                }
            });
        }

        // ---- 播放地址校验：只接受央视域名下的 HTTP(S) 地址 ----
        // Parse only an HTTP(S) authority for validation. Never reconstruct a signed
        // URL: its original escaping and query byte order must remain unchanged.
        function playbackHost(url) {
            if (typeof url !== "string" || /[\s\u0000-\u001f\u007f\\]/.test(url)) return null;
            var match = /^(https?):\/\/([^\/?#]+)(?:[\/?#]|$)/i.exec(url);
            if (!match || match[2].indexOf("@") !== -1 || match[2].indexOf("%") !== -1) return null;
            var authority = match[2].toLowerCase();
            var parts = /^([a-z0-9.-]+)(?::([0-9]{1,5}))?$/.exec(authority);
            if (!parts || (parts[2] && (Number(parts[2]) < 1 || Number(parts[2]) > 65535))) return null;
            var host = parts[1];
            if (
                host.length > 253 ||
                host.split(".").some(function (label) {
                    return !label || label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label);
                })
            )
                return null;
            var suffixes = ["cctv.cn", "cctv.com", "cctvpic.com", "citvc.com", "yangshipin.cn", "cntv.cn", "cntv.com"];
            return suffixes.some(function (suffix) {
                return host === suffix || host.slice(-(suffix.length + 1)) === "." + suffix;
            })
                ? host
                : null;
        }
        function isAllowedPlaybackURL(url) {
            return playbackHost(url) !== null;
        }
        function collectCandidates(payload) {
            var all = [];
            if (typeof payload.playurl === "string") all.push(payload.playurl);
            var backup = payload.backurl_list || payload.backurlList || payload.backurl;
            if (Array.isArray(backup))
                backup.forEach(function (item) {
                    if (typeof item === "string") all.push(item);
                    else if (item && typeof item === "object") all.push(item.url || item.playurl || "");
                });
            else if (typeof backup === "string") all = all.concat(backup.split(/[;,]\s*(?=https?:\/\/)/i));
            var unique = [];
            all.forEach(function (candidate) {
                if (isAllowedPlaybackURL(candidate) && unique.indexOf(candidate) < 0) unique.push(candidate);
            });
            // Prefer the BK host, as the reference does, without searching the query.
            return unique.sort(function (a, b) {
                var scoreA = playbackHost(a).indexOf("bklive-") >= 0 ? 0 : 1;
                var scoreB = playbackHost(b).indexOf("bklive-") >= 0 ? 0 : 1;
                return scoreA - scoreB || (a < b ? -1 : a > b ? 1 : 0);
            });
        }
        function log(message) {
            if (typeof native !== "undefined" && typeof native.log === "function") native.log(message);
        }
        function publicChannel(channel) {
            return {
                id: channel.id,
                name: channel.name,
                group: channel.group,
                tvgID: channel.tvgID,
                logo: channel.logo,
                definition: channel.definition,
                quality: channel.quality,
                note: channel.note,
            };
        }
        // CDN 的播放票据第一次用于 .m3u8 后会拒绝该票据下的分片；先打一发同目录的 .ts
        // （名字不存在也没关系，404 同样生效）把票据定成“媒体型”，之后清单与分片都能取。
        function prewarmPlayback(url, headers) {
            var match = /^(https?:\/\/[^\/?#]+)(\/[^?#]*)(\?[^#]*)?$/i.exec(String(url || ""));
            if (!match) return Promise.resolve(false);
            var path = match[2] || "";
            var slash = path.lastIndexOf("/");
            if (slash < 0 || slash === path.length - 1) return Promise.resolve(false);
            var name = path.slice(slash + 1).replace(/\.(m3u8|flv)$/i, "");
            if (!name || !/^[A-Za-z0-9_.-]+$/.test(name)) return Promise.resolve(false);
            var probe = match[1] + path.slice(0, slash + 1) + name + "-1.ts" + (match[3] || "");
            return http({ url: probe, method: "GET", headers: headers || {}, timeoutSeconds: 8 })
                .then(function () {
                    return true;
                })
                .catch(function () {
                    return false;
                });
        }

        // ---- BK 解析主流程：----
        function resolveChannel(channel, playbacktime, hostBase, label, timeoutSeconds) {
            log(label + " resolve start: " + channel.id + " (" + channel.definition + ")");
            var result = Promise.resolve()
                .then(function () {
                    return http(upstreamRequest(channel, playbacktime, hostBase, timeoutSeconds));
                })
                .then(function (response) {
                    if (response.status < 200 || response.status > 299) throw new Error("源站 HTTP " + response.status);
                    var payload;
                    try {
                        payload = JSON.parse(response.body);
                    } catch (_) {
                        throw new Error("源站未返回有效 JSON");
                    }
                    if (!payload || typeof payload !== "object" || Array.isArray(payload))
                        throw new Error("源站响应结构不正确");
                    if (
                        (typeof payload.iretcode !== "number" && typeof payload.iretcode !== "string") ||
                        Number(payload.iretcode) !== 0 ||
                        payload.iretcode === ""
                    ) {
                        var code = String(payload.iretcode === undefined ? "missing" : payload.iretcode)
                            .replace(/[^a-zA-Z0-9_-]/g, "")
                            .slice(0, 24);
                        throw new Error("源站拒绝解析（iretcode=" + code + "）");
                    }
                    var candidates = collectCandidates(payload);
                    if (!candidates.length) throw new Error("源站没有返回可接受的 HTTP(S) 播放 URL");
                    const at = new Date().toISOString();
                    log(
                        label + " resolve success: " +
                        channel.id +
                        "; candidates=" +
                        candidates.length +
                        "; host=" +
                        playbackHost(candidates[0]),
                    );
                    return {
                        ok: true,
                        channel: publicChannel(channel),
                        url: candidates[0],
                        candidates: candidates,
                        headers: PLAYBACK_HEADERS,
                        source: label === "liveinfo" ? "liveinfo live" : "BK live",
                        quality: channel.quality,
                        resolvedAt: at,
                    };
                })
                .catch(function (error) {
                    const at = new Date().toISOString();
                    var diagnostic = sanitizedDiagnostic(error.message);
                    log(label + " resolve failed: " + channel.id + "; " + diagnostic);
                    return {
                        ok: false,
                        channel: publicChannel(channel),
                        url: null,
                        candidates: [],
                        headers: {},
                        source: label === "liveinfo" ? "liveinfo live" : "BK live",
                        quality: channel.quality,
                        resolvedAt: at,
                        error: diagnostic,
                    };
                });
            return result;
        }

        // ---- 导出给服务入口 ----
        return {
            // timeoutSeconds 可省略（默认 15）；续期与起播的关键路径上传较短的值。
            resolve: function (channel, playbacktime, timeoutSeconds) {
                return resolveChannel(channel, playbacktime, BK_HOST, "BK", timeoutSeconds);
            },
            resolveLiveinfo: function (channel, playbacktime, timeoutSeconds) {
                return resolveChannel(channel, playbacktime, LIVEINFO_HOST, "liveinfo", timeoutSeconds);
            },
            prewarm: prewarmPlayback,
            testing: {
                teaBlockHex: function (block, key) {
                    return toHex(teaBlock(fromHex(block), fromHex(key)));
                },
                checksumHex: function (hex) {
                    return checksum(fromHex(hex));
                },
                createCKeyVector: function (channelID, timestamp, initialByte) {
                    var next = initialByte;
                    return createCKey(channelID, timestamp, function (count) {
                        var bytes = [];
                        for (var i = 0; i < count; i++) bytes.push(next++ & 255);
                        return bytes;
                    });
                },
                isAllowedPlaybackURL: isAllowedPlaybackURL,
                collectCandidates: collectCandidates,
            },
        };
    }

    /*
     * ③ Device 协议 createDeviceProtocol() —— 脚本内部模块，只由服务入口调用，宿主不直接调用。
     *
     */
    function createDeviceProtocol() {
        // ---- 协议常量、频道 Live ID、默认设备模板 ----
        const AK = "9f5c54c4ed0e50109b800f7e28fec205";
        const PUBLIC_KEY =
            "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAkKeLy4ywWLSnBkwRyqYgF3HMIj05V5uuh5HjyEsZOWnu1NHu3jPQv3sr32wwQNYv5qapsNXmNgLUDHtgHZxqPQAYXltjSRc0qhcD286t62wOIHId8zXS3s1Jy4rgU4qjQWzI9rp/1sE0pMsmwTaJa4zuJ5iz8VwF8Av5oJ1k+HxY+/HLnjNlW1hmWLpuDYmkZYuAoTHa1VGeHQh9FEKI8ZcL3GTQphShUoC+Kg3P1hGUVTtCYapmzPS5lkAdwebuzwvTCfGiTErYZCnPBUSeV7BVlgjtLYIi29KvF0a8FHsJMfe/UdHcyW/RihsIYOtDQcRRpFGXyPXbVrzFJse24QIDAQAB";
        const LIVE_IDS = {
            "cctv1": "Live1717729995180256",
            "cctv2": "Live1718261577870260",
            "cctv3": "Live1718261955077261",
            "cctv4": "Live1718276148119264",
            "cctv5": "Live1719474204987287",
            "cctv5p": "Live1719473996025286",
            "cctv7": "Live1718276412224269",
            "cctv8": "Live1718276458899270",
            "cctv9": "Live1718276503187272",
            "cctv10": "Live1718276550002273",
            "cctv11": "Live1718276603690275",
            "cctv12": "Live1718276623932276",
            "cctv13": "Live1718276575708274",
            "cctv14": "Live1718276498748271",
            "cctv15": "Live1718276319614267",
            "cctv16": "Live1718276256572265",
            "cctv17": "Live1718276138318263",
            "cctv4k": "Live1767871224782105",
            "cctv8k": "Live1688400593818102",
            "cctv164k": "Live1704966749996185",
            "cgtn": "Live1719392219423280",
            "cgtnfr": "Live1719392670442283",
            "cgtnru": "Live1719392779653284",
            "cgtnar": "Live1719392885692285",
            "cgtnes": "Live1719392560433282",
            "cgtndoc": "Live1719392360336281",
        };
        // Android TV 设备模板池：首次启动随机抽一台并随身份一起持久化，
        // 之后重启沿用同一台，避免所有实例共用一套固定设备信息。
        const DEVICE_TEMPLATES = [
            {
                // 实测 live/01 对 7680-4320 的屏幕参数直接回 400（投屏只收 4K），故按 4K 上报。
                source: "sony_pool.XR-85Z9K",
                brand: "Sony",
                manufacturer: "Sony",
                model: "XR-85Z9K",
                report_model: "XR85Z9K",
                hardware: "mt5895",
                board: "mt5895",
                version_id: "SONYTV.2022.XR_85Z9K",
                screen_param: "3840-2160-320",
                cast_model: "XR-85Z9K",
                android: "12",
            },
            {
                source: "xiaomi_pool.MiTV-Master-77",
                brand: "Xiaomi",
                manufacturer: "Xiaomi",
                model: "MiTV-Master-77",
                report_model: "MiTV-Master-77",
                hardware: "mt9652",
                board: "mt9652",
                version_id: "RQ1A.220304.001",
                screen_param: "3840-2160-320",
                cast_model: "MiTV-Master-77",
                android: "11",
            },
            {
                source: "tcl_pool.65C12",
                brand: "TCL",
                manufacturer: "TCL",
                model: "65C12",
                report_model: "65C12",
                hardware: "mt9652",
                board: "mt9652",
                version_id: "TCL.2022.65C12",
                screen_param: "3840-2160-320",
                cast_model: "65C12",
                android: "12",
            },
            {
                source: "hisense_pool.65E8G",
                brand: "Hisense",
                manufacturer: "Hisense",
                model: "65E8G",
                report_model: "65E8G",
                hardware: "mt9652",
                board: "mt9652",
                version_id: "Vidaa.2023.65E8G",
                screen_param: "3840-2160-320",
                cast_model: "65E8G",
                android: "11",
            },
            {
                source: "skyworth_pool.65A5",
                brand: "Skyworth",
                manufacturer: "Skyworth",
                model: "65A5",
                report_model: "65A5",
                hardware: "mt9652",
                board: "mt9652",
                version_id: "SkyOS.2022.65A5",
                screen_param: "3840-2160-320",
                cast_model: "65A5",
                android: "10",
            },
            {
                source: "changhong_pool.65D8K",
                brand: "Changhong",
                manufacturer: "Changhong",
                model: "65D8K",
                report_model: "65D8K",
                hardware: "mt9652",
                board: "mt9652",
                version_id: "CHiQ.2023.65D8K",
                screen_param: "3840-2160-320",
                cast_model: "65D8K",
                android: "11",
            },
            {
                source: "konka_pool.65A5",
                brand: "Konka",
                manufacturer: "Konka",
                model: "65A5",
                report_model: "65A5",
                hardware: "mt9652",
                board: "mt9652",
                version_id: "KKTV.2022.65A5",
                screen_param: "3840-2160-320",
                cast_model: "65A5",
                android: "10",
            },
            {
                source: "philips_pool.65PUF8306",
                brand: "Philips",
                manufacturer: "Philips",
                model: "65PUF8306",
                report_model: "65PUF8306",
                hardware: "mt5895",
                board: "mt5895",
                version_id: "TPM191E.2021.65PUF8306",
                screen_param: "3840-2160-320",
                cast_model: "65PUF8306",
                android: "10",
            },
        ];
        function pickTemplate(h) {
            return DEVICE_TEMPLATES[parseInt(h.randomHex(2), 16) % DEVICE_TEMPLATES.length];
        }
        const BASE = "https://ytpaddr.cctv.cn/gsnw/";
        let host,
            identity,
            session = null,
            initializing = null,
            transactions = Promise.resolve(),
            lastControl = 0,
            lastAccess = 0,
            blockedUntil = 0,
            lastFailure = null,
            liveBad = 0,
            cloudWarning = null,
            renewing = null,
            renewNotBefore = 0,
            resolveTokens = new Map(); // 频道 id → 尚未完成的解析令牌（换台时取消）
        // 服务端会话按 2 小时有效期处理：到点要重新 app/start。临近到期时在后台先换好新会话，
        // 否则下一次换台要在关键路径上等重建（5～7 秒）。
        const SESSION_TTL_MS = 7200000,
            SESSION_RENEW_AT_MS = 5700000,
            SESSION_RENEW_RETRY_MS = 600000,
            CLOUD_RECHECK_MS = 6 * 3600 * 1000,
            DEVICE_URL_TTL = 1800; // 秒；设备线路地址的缓存有效期（实测同一张地址能用约 2 小时）
        const responses = new WeakMap();
        const links = new Map(),
            mediaLinks = new Map();
        function fail(stage, message, code, status) {
            const e = new Error(message);
            e.stage = stage;
            e.code = code;
            if (status) e.status = status;
            return e;
        }
        function stable(value, slash = false) {
            function sort(v) {
                if (Array.isArray(v)) return v.map(sort);
                if (v && typeof v === "object") {
                    const o = {};
                    Object.keys(v)
                        .sort()
                        .forEach((k) => (o[k] = sort(v[k])));
                    return o;
                }
                return v;
            }
            const text = JSON.stringify(sort(value));
            return slash ? text.replace(/\//g, "\\/") : text;
        }
        function hashcode(value) {
            let h = 0;
            for (const c of value) h = (Math.imul(h, 31) + c.codePointAt(0)) | 0;
            return h;
        }
        function signedHex32(value) {
            return (value < 0 ? "ffffffff" : "00000000") + (value >>> 0).toString(16).padStart(8, "0");
        }
        function uid(p, h) {
            const b =
                "1698" +
                [
                    "hardware",
                    "board",
                    "brand",
                    "device",
                    "manufacturer",
                    "model",
                    "product",
                    "tags",
                    "build_type",
                    "user",
                    "resolution",
                    "mac",
                ]
                    .map((k) => p[k])
                    .join("");
            return h.crypto
                .digest("sha1", p.android_id + "|" + signedHex32(hashcode(b)) + signedHex32(hashcode(p.model)))
                .toUpperCase();
        }
        function fingerprint(x, ms, h) {
            const day = Math.floor((Math.floor(ms / 1000) + 28800) / 86400) * 86400000 - 28800000;
            return h.crypto.digest("sha256", h.crypto.digest("sha256", AK + x + ms + day));
        }
        function uuid() {
            const a = host.randomHex(16).split("");
            a[12] = "4";
            a[16] = ((parseInt(a[16], 16) & 3) | 8).toString(16);
            const s = a.join("");
            return s.slice(0, 8) + "-" + s.slice(8, 12) + "-" + s.slice(12, 16) + "-" + s.slice(16, 20) + "-" + s.slice(20);
        }
        function createIdentity(h) {
            const t = pickTemplate(h),
                release = t.android || "12",
                id = (t.brand + "_" + t.model)
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "_")
                    .replace(/_$/, "");
            const mac = h.randomHex(6).match(/../g);
            mac[0] = ((parseInt(mac[0], 16) | 2) & 254).toString(16).padStart(2, "0");
            const p = {
                android_id: h.randomHex(8),
                mac: mac.join(":"),
                hardware: t.hardware,
                board: t.board,
                brand: t.brand,
                device: id,
                manufacturer: t.manufacturer,
                model: t.model,
                product: id,
                tags: "release-keys",
                build_type: "user",
                user: "build",
                resolution: t.screen_param.split("-").slice(0, 2).join("*"),
                display: t.model + "-user " + release + " " + t.version_id + " 2024 release-keys",
                version_id: t.version_id,
                host: t.brand.toLowerCase() + "-tv-build",
                fingerprint:
                    t.manufacturer + "/" + id + "/" + id + ":" + release + "/" + t.version_id + "/2024:user/release-keys",
                report_model: t.report_model,
                android: release,
            };
            sharedDeviceRelease = release;
            return {
                schema_version: 1,
                profile: p,
                profile_source: t.source,
                screen_param: t.screen_param,
                cast_model: t.cast_model,
                cloud_guid: "",
                registered_at: 0,
            };
        }
        function keyBytes(key, h) {
            let hex = h.bytes.convert(key, "utf8", "hex");
            return h.bytes.convert((hex + "00".repeat(32)).slice(0, 64), "hex", "base64");
        }
        // 宿主的 base64 解码（bytes.convert）在不同版本里对标得过 URL_SAFE，标准字母表里的
        // “+”“/”会被判成 bad base-64；这里用纯 JS 解码，兼容标准与 URL-safe 两种写法。
        function base64Bytes(value) {
            if (typeof value !== "string" || !value) return [];
            const text = value.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
            const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
            const out = [];
            let buffer = 0,
                bits = 0;
            for (let i = 0; i < text.length; i++) {
                const ch = text.charAt(i);
                if (ch === "=") break;
                const index = alphabet.indexOf(ch);
                if (index < 0) throw new Error("Invalid base64 data");
                buffer = (buffer << 6) | index;
                bits += 6;
                if (bits >= 8) {
                    bits -= 8;
                    out.push((buffer >> bits) & 0xff);
                }
            }
            return out;
        }
        function decrypt(value, key, h = host) {
            try {
                const bytes = base64Bytes(h.crypto.open({ key: keyBytes(key, h), data: value }));
                return h.bytes.convert(
                    bytes.map((b) => b.toString(16).padStart(2, "0")).join(""),
                    "hex",
                    "utf8",
                );
            } catch (_) {
                throw fail("decrypt", "AES-GCM authentication or encoding failed");
            }
        }
        function encrypt(value, key) {
            return host.crypto.seal({ key: keyBytes(key, host), data: host.bytes.convert(value, "utf8", "base64") });
        }
        function headers(context, content = "application/json", time) {
            return {
                "Accept": "application/json",
                "Accept-Language": "zh-CN,zh;q=0.8",
                "Referer": "api.cctv.cn",
                "User-Agent": "cctv_app_tv",
                "UID": context.profile.android_id,
                appChannel: "dangbei",
                "X-Uid": context.x_uid,
                "X-Fingerprint": context.x_fingerprint,
                "X-Version": "1.4.1",
                "X-Timestamp": String(time || host.now()),
                "X-Nonce": uuid(),
                "Content-Type": content,
                "Cache-Control": "no-cache",
            };
        }
        function common(context, sdk = "") {
            const p = context.profile;
            const v = {
                cctv_id: context.x_uid,
                device_id: p.android_id,
                idfa: "",
                idfv: "",
                user_id: "",
                app_key: "1178c84d-4818-44ff-b415-02106e87e144",
                imei: "",
                android_id: p.android_id,
                mac: p.mac,
                device_builder_type: p.build_type,
                device_hardware: p.hardware,
                device_board: p.board,
                device_brand: p.brand,
                device_params: p.device,
                device_display: p.display,
                device_version_id: p.version_id,
                device_host: p.host,
                device_product: p.product,
                device_tags: p.tags,
                device_user: p.user,
                device_fingerprint: p.fingerprint,
                device_manufacturer: p.manufacturer,
                device_model: p.report_model || p.model.replace(p.manufacturer, "").replace(/ /g, ""),
                device_resolution: p.resolution,
                system_type: "Android",
                device_type: "TV",
                app_language: "CHINESE",
                app_version: "1.4.1",
                sdk_version: sdk,
                os_version: (p.fingerprint.split(":")[1] || "").split("/")[0],
                app_channel: "dangbei",
                data_time: String(host.now()),
            };
            const limits = {
                device_host: 128,
                device_user: 30,
                device_fingerprint: 128,
                device_model: 50,
                device_resolution: 20,
                app_version: 30,
                sdk_version: 30,
                os_version: 20,
                app_channel: 50,
                data_time: 13,
            };
            Object.keys(v).forEach((k) => (v[k] = String(v[k]).slice(0, limits[k] || 64)));
            return v;
        }
        function transaction(task) {
            const pending = transactions.then(task, task);
            transactions = pending.catch(() => { });
            return pending;
        }
        // 换台时取消上一个频道还没完成的设备解析：它每步之间还要隔 1 秒，后面还有 VDN 与清单探活，
        // 不取消就会占着串行队列拖慢新频道（新频道常在 2.5 秒期限处落到兜底来源）。
        function makeResolveToken(channelId) {
            const token = { channelId, cancelled: false };
            token.signal = new Promise((_, reject) => {
                token.fire = () => reject(cancelledError());
            });
            token.signal.catch(() => { });
            return token;
        }
        function cancelledError() {
            const e = fail("device/cancelled", "Device resolve cancelled: channel switched");
            e.cancelled = true;
            return e;
        }
        function checkToken(token) {
            if (token && token.cancelled) throw cancelledError();
        }
        // 等待期间被取消要立刻放行串行队列，不能等睡满 1 秒。
        function withToken(promise, token) {
            return token ? Promise.race([promise, token.signal]) : promise;
        }
        function cancelResolves(exceptChannelId) {
            let count = 0;
            for (const [id, tokens] of resolveTokens) {
                if (id === exceptChannelId) continue;
                for (const token of tokens) {
                    if (token.cancelled) continue;
                    token.cancelled = true;
                    token.fire();
                    count++;
                }
            }
            return count;
        }
        async function post(
            stage,
            url,
            body,
            extra = {},
            form = false,
            slash = false,
            cloudResponse = false,
            context = identity,
            token = null,
        ) {
            const wait = 1000 - (host.now() - lastControl);
            if (lastControl && wait > 0) await withToken(host.scheduler.sleep(wait), token);
            checkToken(token);
            // app/start must create its fingerprint and timestamp after the pacing wait.
            const payload = typeof body === "function" ? body() : body;
            const additional = typeof extra === "function" ? extra() : extra;
            let response;
            try {
                response = await host.http.request({
                    url,
                    method: "POST",
                    headers: Object.assign(
                        headers(context, form ? "application/x-www-form-urlencoded" : "application/json"),
                        additional,
                    ),
                    body: form ? payload : stable(payload, slash),
                    timeoutSeconds: 15,
                });
            } catch (_) {
                throw fail(stage, stage + " network transport failed");
            } finally {
                lastControl = host.now();
            }
            let value;
            try {
                value = JSON.parse(response.body);
            } catch (_) { }
            const business = resultCode(value);
            if (value && typeof value === "object")
                responses.set(value, { httpStatus: response.status, businessCode: business });
            if (cloudResponse)
                host.log(
                    "DEVICE control stage=" +
                    stage +
                    " HTTP=" +
                    response.status +
                    " business=" +
                    (business ?? "none") +
                    " guidPresent=" +
                    !!guid(value),
                );
            // Python uses cloud result codes even when the endpoint returns HTTP 400.
            // Other endpoints and unknown HTTP errors must never use this exception.
            const registration = cloudResponse && response.status === 400 && [0, 2, 601, 694, 695].includes(business);
            if ((response.status < 200 || response.status >= 300) && !registration) {
                const e = fail(
                    stage,
                    stage + " HTTP " + response.status + (business !== null ? " (business " + business + ")" : ""),
                    response.status,
                );
                e.httpStatus = response.status;
                e.businessCode = business;
                e.responseType = value && typeof value === "object" ? "json" : "non-json";
                throw e;
            }
            if (!value || typeof value !== "object") throw fail(stage, stage + " returned invalid JSON");
            return value;
        }
        function resultCode(v) {
            if (!v || typeof v !== "object") return null;
            for (const k of ["result", "code", "errCode", "errcode", "ret"]) {
                const n = v[k];
                if (typeof n === "number" && Number.isInteger(n)) return n;
                if (typeof n === "string" && /^-?\d+$/.test(n)) return Number(n);
            }
            for (const k of ["data", "error", "response"]) {
                const n = resultCode(v[k]);
                if (n !== null) return n;
            }
            return null;
        }
        function cloudGateway(e) {
            return (
                ["cloud/get", "cloud/register"].includes(e.stage) &&
                [502, 503, 504].includes(e.httpStatus) &&
                e.businessCode == null
            );
        }
        function guid(v) {
            return v && v.data && typeof v.data.guid === "string" ? v.data.guid : "";
        }
        // 云注册被限流（result=2/695）时的本地兜底 guid。
        // 实测（probe_no_guid.py）：live/v1/01、live/v1/02、VDN、heartbeat 对 guid 一律不校验，
        // 随机 UUID 和空串都能拿到 result=0 与真实流；注册只是"拿一个服务端认可的 id"。
        function localGuid(xUid) {
            const hex = host.crypto.digest("sha256", "yspcast|local-guid|" + xUid).slice(0, 32).split("");
            hex[12] = "4";
            hex[16] = ((parseInt(hex[16], 16) & 3) | 8).toString(16);
            const s = hex.join("").toUpperCase();
            return [s.slice(0, 8), s.slice(8, 12), s.slice(12, 16), s.slice(16, 20), s.slice(20, 32)].join("-");
        }
        async function heartbeatCurrent() {
            const s = session;
            if (!s) return;
            const v = await post(
                "heartbeat",
                "https://ytpdata.cctv.cn/das/app/data/message/single",
                () => ({
                    key: "app_heartbeat",
                    value: Object.assign(common(s.identity), { network_type: "WiFi", guid: s.guid, other: "" }),
                }),
                {},
                false,
                false,
                false,
                s.identity,
            );
            const code = resultCode(v);
            if (code !== null && code !== 0) {
                session = null;
                const e = fail("heartbeat", "Heartbeat rejected", code);
                Object.assign(e, responses.get(v) || {}, { responseType: "json" });
                throw e;
            }
            if (host.now() - s.created >= SESSION_RENEW_AT_MS && host.now() >= renewNotBefore && !renewing) renew();
        }
        function heartbeat() {
            return transaction(heartbeatCurrent);
        }
        // 后台换新会话（不占换台的关键路径）。失败时不动仍在有效期内的旧会话，稍后再试；
        // 旧会话真到 2 小时还没换成功，仍由 ensure() 按需重建。
        function renew() {
            if (renewing) return renewing;
            const previous = session;
            renewing = transaction(async () => {
                try {
                    await bootstrap();
                    host.log("DEVICE session renewed");
                } catch (e) {
                    if (previous && host.now() - previous.created < SESSION_TTL_MS) session = previous;
                    if (e && (e.httpStatus === 400 || e.businessCode === 400)) {
                        identity = createIdentity(host);
                        persist();
                        host.log("DEVICE rotate identity after HTTP 400 (renew)");
                    }
                    blockedUntil = 0;
                    renewNotBefore = host.now() + SESSION_RENEW_RETRY_MS;
                    rememberFailure(e);
                    host.log("DEVICE renew deferred stage=" + (e.stage || "device") + " " + String(e.message).slice(0, 80));
                }
            }).finally(() => {
                renewing = null;
            });
            return renewing;
        }
        async function bootstrap() {
            const context = JSON.parse(JSON.stringify(identity)),
                savedUID = identity.x_uid;
            let time;
            context.x_uid = uid(context.profile, host);
            const app = await post(
                "app/start",
                BASE + "api/app/start/v1/01",
                () => {
                    time = host.now();
                    context.x_fingerprint = fingerprint(context.x_uid, time, host);
                    return { key: "app_start_d1", value: common(context) };
                },
                () => ({ UID: "", "X-Timestamp": String(time) }),
                false,
                true,
                false,
                context,
            );
            const encrypted = typeof app.data === "string" ? app.data : app.data && app.data.key;
            if (typeof encrypted !== "string") throw fail("app/start", "Missing encrypted session key", resultCode(app));
            const key = decrypt(encrypted, context.x_fingerprint.slice(0, 32));
            const savedGUID =
                savedUID === context.x_uid &&
                ((typeof context.cloud_guid === "string" && context.cloud_guid.trim()) ||
                    (typeof context.local_guid === "string" && context.local_guid.trim()) ||
                    "");
            cloudWarning = null;
            // 云端注册实测一直不可用（business 695）。拿到过一次“没有云端 guid”后，6 小时内直接
            // 用已保存 / 本地生成的 guid，省掉这次必然白跑的往返（起播路径上就是 1 秒多）；到期再试，
            // 云端恢复了就照旧用云端 guid。
            const cloudSkipped =
                Number(identity.cloud_unavailable_at) > 0 &&
                host.now() - Number(identity.cloud_unavailable_at) < CLOUD_RECHECK_MS;
            let value,
                cloud = "",
                code = null;
            if (cloudSkipped) {
                cloudWarning = { stage: "cloud/get", skipped: true, recovery: "saved-guid", at: host.now() / 1000 };
                host.log("DEVICE cloud/get skipped (unavailable recently)");
            } else {
                const body = {
                    device_name: "央视频电视投屏助手",
                    device_id: host.crypto.rsaEncrypt({
                        publicKey: PUBLIC_KEY,
                        data: host.bytes.convert(context.x_uid, "utf8", "base64"),
                    }),
                };
                let retries = 0;
                const get = async () => {
                    for (; ;) {
                        try {
                            return await post(
                                "cloud/get",
                                "https://ytpcloudws.cctv.cn/cloudps/wssapi/device/v2/get",
                                body,
                                {},
                                false,
                                false,
                                true,
                                context,
                            );
                        } catch (e) {
                            // Reads may retry once only when no saved identity can recover the session.
                            if (!savedGUID && cloudGateway(e) && retries < 1) {
                                retries++;
                                host.log("DEVICE cloud/get gateway retry=1/1 HTTP=" + e.httpStatus);
                                continue;
                            }
                            throw e;
                        }
                    }
                };
                try {
                    value = await get();
                    cloud = guid(value);
                    code = resultCode(value);
                    if (!cloud && [601, 2].includes(code)) {
                        for (let i = 0; i < 2; i++) {
                            value = await post(
                                "cloud/register",
                                "https://ytpcloudws.cctv.cn/cloudps/wssapi/device/v2/register",
                                body,
                                {},
                                false,
                                false,
                                true,
                                context,
                            );
                            cloud = guid(value);
                            code = resultCode(value);
                            if (cloud || code !== 695) break;
                        }
                        if (!cloud && [0, 694, 2].includes(code)) {
                            value = await get();
                            cloud = guid(value);
                            code = resultCode(value);
                        }
                    }
                } catch (e) {
                    if (!savedGUID || !cloudGateway(e)) throw e;
                    cloudWarning = {
                        stage: e.stage,
                        httpStatus: e.httpStatus ?? null,
                        businessCode: null,
                        recovery: "persisted-guid",
                        at: host.now() / 1000,
                    };
                    host.log(
                        "DEVICE cloud unavailable stage=" + e.stage + " HTTP=" + e.httpStatus + " recovery=persisted-guid",
                    );
                }
                if (cloud) delete identity.cloud_unavailable_at;
                else identity.cloud_unavailable_at = host.now();
            }
            let guidSource = "cloud";
            if (!cloud && savedGUID && (cloudSkipped || [0, 2, 601, 694, 695].includes(code) || cloudWarning)) {
                cloud = savedGUID;
                guidSource = "persisted";
                host.log(
                    "DEVICE restore guidSource=persisted " +
                    (cloudWarning && cloudWarning.httpStatus
                        ? "afterHTTP=" + cloudWarning.httpStatus
                        : cloudSkipped
                          ? "afterSkipped"
                          : "afterBusiness=" + code),
                );
            }
            if (!cloud) {
                cloud = localGuid(context.x_uid);
                guidSource = "local";
                host.log("DEVICE cloud registration unavailable (business=" + code + ") recovery=local-guid " + cloud);
            }
            session = { key, guid: cloud, created: host.now(), identity: context, guidSource };
            // 首轮心跳必须排在 live/02、live/01 之前：实测省掉它（想省 1 秒起播）后这两个接口直接回
            // HTTP 400 (business 400)，起播反而失败。A cached guid is only a recovery candidate;
            // heartbeat must still accept it.
            await heartbeatCurrent();
            identity.x_uid = context.x_uid;
            if (guidSource === "local") {
                identity.local_guid = cloud;
            } else {
                identity.cloud_guid = cloud;
                delete identity.local_guid;
            }
            identity.guid_origin = guidSource;
            identity.registered_at = identity.registered_at || Math.floor(host.now() / 1000);
            persist();
            blockedUntil = 0;
            lastFailure = null;
            host.log("DEVICE session ready guidSource=" + guidSource);
            return session;
        }
        function rememberFailure(e) {
            lastFailure = {
                stage: e.stage || "device",
                code: e.code ?? null,
                httpStatus: e.httpStatus ?? null,
                businessCode: e.businessCode ?? null,
                responseType: e.responseType || null,
                // 网关限流（HTTP 400）：要换设备身份才能恢复，不适合自动重试。
                gated: !!(e && (e.httpStatus === 400 || e.businessCode === 400)),
                at: host.now() / 1000,
                retryAt: blockedUntil / 1000,
            };
        }
        async function ensure() {
            lastAccess = host.now();
            if (initializing) return initializing;
            if (session && host.now() - session.created < SESSION_TTL_MS) return session;
            if (host.now() < blockedUntil) {
                const reason = lastFailure
                    ? " after " +
                    lastFailure.stage +
                    (lastFailure.businessCode !== null ? " (business " + lastFailure.businessCode + ")" : "")
                    : "";
                const e = fail("device/cooldown", "Device initialization is cooling down" + reason);
                e.retryAt = blockedUntil / 1000;
                throw e;
            }
            initializing = bootstrap()
                .catch((e) => {
                    session = null;
                    const gated = e && (e.httpStatus === 400 || e.businessCode === 400);
                    blockedUntil = host.now() + (gated ? 60000 : 30000);
                    if (gated) {
                        // 限流窗口内换一套设备身份，下一轮重新注册。
                        identity = createIdentity(host);
                        persist();
                        host.log("DEVICE rotate identity after HTTP 400");
                    }
                    rememberFailure(e);
                    throw e;
                })
                .finally(() => {
                    initializing = null;
                });
            return initializing;
        }
        function form(value) {
            return Object.keys(value)
                .map(
                    (k) =>
                        encodeURIComponent(k) +
                        "=" +
                        encodeURIComponent(value[k])
                            .replace(/%20/g, "+")
                            .replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()),
                )
                .join("&");
        }

        const APP_SECRET_IDLE_MS = 300000;
        function reusableAppSecret(s) {
            return s.appSecret && host.now() - s.appSecretUsedAt < APP_SECRET_IDLE_MS ? s.appSecret : null;
        }
        async function appSecret(s, token = null) {
            const cached = reusableAppSecret(s);
            if (cached) return cached;
            const two = await post(
                "live/02",
                BASE + "api/live/v1/02",
                { guid: encrypt("", s.key) },
                {},
                false,
                false,
                false,
                s.identity,
                token,
            );
            const secretValue =
                typeof two.data === "string" ? two.data : two.data && (two.data.appSecret || two.data.app_secret);
            if (typeof secretValue !== "string") throw fail("live/02", "Missing appSecret", resultCode(two));
            s.appSecret = decrypt(secretValue, s.key);
            s.appSecretUsedAt = host.now();
            return s.appSecret;
        }
        async function vdnStream(s, raw, secret, token = null) {
            const random = host.randomHex(4) + "-0000-" + host.randomHex(2) + "-0000-00000000" + host.randomHex(2);
            const sign = host.crypto.digest("md5", AK + secret + random);
            const vdn = await post(
                "VDN",
                "https://ytpvdn.cctv.cn/cctvmobileinf/rest/cctv/videoliveUrl/getstream",
                form({
                    appcommon: stable({ adid: "", av: "1.4.1", an: "央视频电视投屏助手", ap: "cctv_app_tv" }),
                    url: raw,
                }),
                { APPID: AK, APPSIGN: sign, APPRANDOMSTR: random },
                true,
                false,
                false,
                s.identity,
                token,
            );
            if (String(vdn.succeed).replace(/"/g, "") !== "1" || typeof vdn.url !== "string" || !/^https?:\/\//.test(vdn.url))
                throw fail("VDN", "VDN returned no final URL", resultCode(vdn));
            return { vdn, sign, random };
        }
        // ---- 直播解析（服务入口调用）----
        function resolve(channel, rate = "36p", liveId = "") {
            const token = makeResolveToken(channel.id);
            let tokens = resolveTokens.get(channel.id);
            if (!tokens) resolveTokens.set(channel.id, (tokens = new Set()));
            tokens.add(token);
            return transaction(() => {
                checkToken(token);
                return resolveCurrent(channel, rate, liveId, token);
            }).finally(() => {
                tokens.delete(token);
                if (!tokens.size && resolveTokens.get(channel.id) === tokens) resolveTokens.delete(channel.id);
            });
        }
        async function resolveCurrent(channel, rate, liveIdOverride, token = null) {
            const liveId = liveIdOverride || LIVE_IDS[channel.id] || "";
            if (!liveId) throw fail("device/channel", "Device route unavailable for this channel", null, 422);
            checkToken(token);
            lastAccess = host.now();
            for (const [key, time] of links)
                if (
                    lastAccess - time > 15000 &&
                    !Array.from(mediaLinks.values()).some((v) => v.channelID === key && lastAccess - v.at < 120000)
                )
                    links.delete(key);
            // 频道表常驻时链接配额会被换台快速耗尽，逐出最久未用的记录而不是直接失败。
            if (!links.has(channel.id) && links.size >= 6) {
                const oldest = Array.from(links.entries()).sort((a, b) => a[1] - b[1])[0];
                if (oldest) links.delete(oldest[0]);
            }
            const s = await withToken(ensure(), token);
            checkToken(token);
            try {
                const one = await post(
                    "live/01",
                    BASE + "api/live/v1/01",
                    {
                        screenParam: s.identity.screen_param,
                        rate: "",
                        // Android 版（CloudDlnaPlayManager.getClientInfo）与旧 iOS 版只差这三行。
                        systemType: "android",
                        model: s.identity.profile.brand + "-" + s.identity.profile.model,
                        id: liveId,
                        userId: "",
                        clientSign: "cctvVideo",
                        deviceId: { serial: "", imei: "", android_id: "" },
                    },
                    {},
                    false,
                    false,
                    false,
                    s.identity,
                    token,
                );
                liveBad = 0;
                const videos = one.data && (one.data.videoList || one.data.videos);
                if (!Array.isArray(videos)) throw fail("live/01", "Missing videos", resultCode(one));
                const candidates = videos.filter((v) => v && typeof v.url === "string" && v.url);
                const video = candidates.find((v) => v.rate === rate) || candidates[0];
                if (!video) throw fail("live/01", "No usable video URL");
                const safeRate = (v) => (/^\d+p$/.test(v || "") ? v : "other");
                host.log(
                    "DEVICE live channel=" +
                    channel.id +
                    " selectedRate=" +
                    safeRate(video.rate) +
                    " availableRates=" +
                    candidates.map((v) => safeRate(v.rate)).join(","),
                );
                const raw = /^https?:\/\//.test(video.url) ? video.url : decrypt(video.url, s.key);
                checkToken(token);
                let signed;
                const reused = !!reusableAppSecret(s);
                try {
                    signed = await vdnStream(s, raw, await appSecret(s, token), token);
                } catch (e) {
                    if (e.cancelled) throw e;
                    if (!reused) throw e;
                    host.log("DEVICE appSecret reuse rejected stage=" + (e.stage || "VDN") + "; refreshing live/02");
                    s.appSecret = null;
                    signed = await vdnStream(s, raw, await appSecret(s, token), token);
                }
                s.appSecretUsedAt = host.now();
                const { vdn, sign, random } = signed;
                links.set(channel.id, host.now());
                return {
                    url: vdn.url,
                    headers: {
                        UID: s.identity.profile.android_id,
                        APPID: AK,
                        APPSIGN: sign,
                        APPRANDOMSTR: random,
                        Referer: "api.cctv.cn",
                        "User-Agent": "cctv_app_tv",
                    },
                    source: "device",
                    rate: video.rate || "",
                    quality: video.rateName || video.rate || "未验证",
                    // 实测同一张投屏清单地址能连用约 2 小时（分片票据随清单每次重取刷新）。播放中
                    // 每 30 秒探活、到期前 2 分钟后台换新地址，地址失效时由 401/403 触发 refresh 兜底；
                    // 换台回到近半小时内看过的台时地址还在缓存里，起播不用再解析。
                    expiresAt: host.now() / 1000 + DEVICE_URL_TTL,
                    candidates: [vdn.url],
                    resolutionVerified: false,
                };
            } catch (e) {
                if (e.cancelled) throw e;
                if (e.stage === "decrypt" || [400, 401, 403].includes(e.code)) {
                    session = null;
                    blockedUntil = host.now() + 5000;
                }
                // 同一身份连续两次 live/01 400：设备指纹被闸，换一套身份让下一轮重新注册。
                if (e.stage === "live/01" && e.httpStatus === 400) {
                    liveBad += 1;
                    if (liveBad >= 2) {
                        liveBad = 0;
                        identity = createIdentity(host);
                        persist();
                        host.log("DEVICE rotate identity after live/01 400");
                    }
                }
                rememberFailure(e);
                throw e;
            }
        }
        function mediaActivity(event) {
            if (event.kind === "closed") {
                mediaLinks.delete(event.sessionID);
                return;
            }
            if (event.kind !== "activity") return;
            const now = host.now();
            for (const [id, value] of mediaLinks) if (now - value.at >= 120000) mediaLinks.delete(id);
            mediaLinks.set(event.sessionID, { channelID: event.channelID, at: now });
            lastAccess = now;
            links.set(event.channelID, now);
        }
        function persist() {
            const value = Object.assign({}, identity);
            delete value.x_fingerprint;
            host.storage.set("identity", value);
        }
        function start(h) {
            host = h;
            identity = h.storage.get("identity");
            // 宿主 storage 对对象可能回传 JSON 字符串，两种形态都要认。
            if (typeof identity === "string" && identity) {
                try {
                    identity = JSON.parse(identity);
                } catch (_) {
                    identity = null;
                }
            }
            if (identity) delete identity.x_fingerprint;
            if (
                !identity ||
                !identity.profile ||
                !/^[a-f0-9]{16}$/i.test(identity.profile.android_id || "") ||
                !identity.profile.mac
            ) {
                identity = createIdentity(h);
                h.storage.set("identity", identity);
            } else if (identity.profile.android) {
                sharedDeviceRelease = String(identity.profile.android);
            }
            h.scheduler.every("ysp-heartbeat", 30000, heartbeat);
        }
        function prewarm() {
            return transaction(async () => {
                lastAccess = host.now();
                const s = await ensure();
                // 顺手取一张 appSecret：之后首个频道只剩 live/01 → VDN 两步。
                if (reusableAppSecret(s)) return;
                try {
                    await appSecret(s);
                } catch (_) {
                    // 取不到也无妨，解析时按常规流程再取。
                }
            });
        }
        return {
            start,
            prewarm,
            resolve,
            cancelResolves,
            mediaActivity,
            liveIDs: LIVE_IDS,
            heartbeat,
            status: () => ({
                sessionActive: !!session,
                linkedChannels: links.size,
                guidSource: session ? session.guidSource : null,
                cooldown: host ? Math.max(0, blockedUntil - host.now()) : 0,
                lastFailure,
                cloudWarning,
            }),
            stop: () => {
                persist();
                session = null;
                renewing = null;
                renewNotBefore = 0;
                links.clear();
                mediaLinks.clear();
            },
            // 仅供测试。
            testing: {
                stable,
                hashcode,
                uid,
                fingerprint,
                keyBytes,
                resultCode,
                createIdentity,
                common,
                publicKey: PUBLIC_KEY,
            },
        };
    }

    /*
     * ④ JCE 协议 createJCEProtocol() —— 脚本内部模块，只由服务入口调用，宿主不直接调用。
     *
     */
    function createJCEProtocol() {
        let host,
            guid,
            identity,
            flow = Promise.resolve(),
            lastRequestAt = -Infinity,
            lastPlaybackSuccessAt = -Infinity,
            inFlight = false,
            interactiveTicket = 0,
            gateWaiter = null,
            directoryCache = null,
            directoryAt = 0;
        const PLAYBACK_PRIMARY_HOST = /^(https?:\/\/)tlivecloud-playback-cdn(\.ysp\.cctv\.cn(?=[/?#]|$))/i;
        const PLAYBACK_COOLDOWN_MS = 10200;
        const GATE_TIMER = "jce-gate";
        const PACING_TIMER = "jce-pacing";
        function be(value, n) {
            const out = [];
            for (let i = n - 1; i >= 0; i--) out.push(Math.floor(value / Math.pow(256, i)) & 255);
            return out;
        }
        function W() {
            this.b = [];
        }
        W.prototype.head = function (type, tag) {
            this.b.push(tag < 15 ? (tag << 4) | type : 240 | type);
            if (tag >= 15) this.b.push(tag);
        };
        W.prototype.number = function (v, tag) {
            if (!Number.isSafeInteger(v)) throw new Error("JCE integer outside safe range");
            if (v === 0) {
                this.head(12, tag);
                return;
            }
            const n =
                v >= -128 && v <= 127 ? 1 : v >= -32768 && v <= 32767 ? 2 : v >= -2147483648 && v <= 2147483647 ? 4 : 8;
            this.head({ 1: 0, 2: 1, 4: 2, 8: 3 }[n], tag);
            this.b.push(...be(v, n));
        };
        function utf8(s) {
            const text = unescape(encodeURIComponent(s));
            return Array.from(text, (c) => c.charCodeAt(0));
        }
        function text(b) {
            return decodeURIComponent(escape(String.fromCharCode(...b)));
        }
        W.prototype.string = function (value, tag) {
            const b = utf8(value);
            this.head(b.length > 255 ? 7 : 6, tag);
            this.b.push(...be(b.length, b.length > 255 ? 4 : 1), ...b);
        };
        W.prototype.bytes = function (b, tag) {
            this.head(13, tag);
            this.head(0, 0);
            this.number(b.length, 0);
            this.b.push(...b);
        };
        W.prototype.struct = function (fn, tag) {
            this.head(10, tag);
            fn(this);
            this.head(11, 0);
        };
        function R(bytes) {
            this.b = bytes;
            this.p = 0;
        }
        R.prototype.get = function (n) {
            if (!Number.isInteger(n) || n < 0 || n > 2097152 || this.p + n > this.b.length)
                throw new Error("Truncated JCE");
            const out = this.b.slice(this.p, this.p + n);
            this.p += n;
            return out;
        };
        R.prototype.num = function (n, signed) {
            const a = this.get(n);
            let v = signed && a[0] & 128 ? -1 : 0;
            for (const c of a) v = v * 256 + c;
            if (!Number.isSafeInteger(v)) throw new Error("JCE integer outside safe range");
            return v;
        };
        R.prototype.head = function () {
            const b = this.num(1, false);
            return [b & 15, b >> 4 === 15 ? this.num(1, false) : b >> 4];
        };
        R.prototype.field = function (depth) {
            const [t] = this.head();
            return this.value(t, depth + 1);
        };
        R.prototype.value = function (t, depth) {
            if (depth > 32) throw new Error("JCE nesting limit");
            if (t <= 3) return this.num([1, 2, 4, 8][t], true);
            if (t === 4 || t === 5) {
                const b = this.get(t === 4 ? 4 : 8);
                const dv = new DataView(new Uint8Array(b).buffer);
                return t === 4 ? dv.getFloat32(0) : dv.getFloat64(0);
            }
            if (t === 6 || t === 7) {
                const b = this.get(this.num(t === 6 ? 1 : 4, false));
                if (b.length > 65536) throw new Error("JCE string limit");
                return text(b);
            }
            if (t === 8 || t === 9) {
                const n = this.field(depth);
                if (!Number.isInteger(n) || n < 0 || n > 4096) throw new Error("JCE collection limit");
                const out = t === 9 ? [] : {};
                for (let i = 0; i < n; i++) {
                    if (t === 9) out.push(this.field(depth));
                    else {
                        const k = this.field(depth);
                        out[k] = this.field(depth);
                    }
                }
                return out;
            }
            if (t === 10) return this.struct(depth + 1);
            if (t === 12) return 0;
            if (t === 13) {
                const [sub] = this.head();
                if (sub !== 0) throw new Error("Invalid JCE byte array");
                return this.get(this.field(depth));
            }
            throw new Error("Unsupported JCE type " + t);
        };
        R.prototype.struct = function (depth = 0) {
            if (depth > 32) throw new Error("JCE nesting limit");
            const out = {};
            while (this.p < this.b.length) {
                const [t, tag] = this.head();
                if (t === 11) return out;
                out[tag] = this.value(t, depth + 1);
            }
            return out;
        };
        function qua(w, id) {
            w.string("3.2.7.26212", 0);
            w.string("302070", 1);
            [1080, 2400, 3].forEach((v, i) => w.number(v, i + 2));
            w.string("12", 5);
            w.number(1, 6);
            w.number(1, 7);
            w.number(420, 8);
            w.string("10070", 9);
            for (let i = 10; i < 15; i++) w.string("", i);
            w.struct((s) => {
                s.number(0, 0);
                s.number(0, 1);
                s.string("", 2);
            }, 15);
            for (let i = 16; i < 19; i++) w.string("", i);
            w.struct((s) => {
                s.number(0, 0);
                s.head(4, 1);
                s.b.push(0, 0, 0, 0);
                s.head(4, 2);
                s.b.push(0, 0, 0, 0);
                s.head(5, 3);
                s.b.push(0, 0, 0, 0, 0, 0, 0, 0);
            }, 19);
            w.string(id.slice(0, 16), 20);
            w.string("Pixel 6", 21);
            w.number(1, 22);
            for (let i = 23; i < 27; i++) w.number(0, i);
            w.string("", 27);
            w.string("", 28);
            w.string(id, 29);
        }
        function toBase64(bytes, h) {
            return h.bytes.convert(bytes.map((b) => b.toString(16).padStart(2, "0")).join(""), "hex", "base64");
        }
        // 宿主 bytes.convert 的 base64 解码在部分版本按 URL_SAFE 解，标准字母表的“+”“/”
        // 会抛 bad base-64；QMF 响应/压缩流必须自行解码，并容忍空 body。
        function fromBase64(value, h) {
            if (typeof value !== "string" || !value) return [];
            const text = value.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
            const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
            const out = [];
            let buffer = 0,
                bits = 0;
            for (let i = 0; i < text.length; i++) {
                const ch = text.charAt(i);
                if (ch === "=") break;
                const index = alphabet.indexOf(ch);
                if (index < 0) throw new Error("Invalid base64 data");
                buffer = (buffer << 6) | index;
                bits += 6;
                if (bits >= 8) {
                    bits -= 8;
                    out.push((buffer >> bits) & 0xff);
                }
            }
            return out;
        }
        function wrap(body, id, reqid, h, cmd = 25312) {
            const w = new W();
            w.struct((s) => {
                s.number(reqid, 0);
                s.number(cmd, 1);
                s.struct((v) => qua(v, id), 2);
                s.string("1200013", 3);
                s.string(id, 4);
                s.head(9, 5);
                s.number(0, 0);
                s.struct(() => { }, 6);
                s.head(9, 7);
                s.number(0, 0);
                [8, 9, 10].forEach((t) => s.number(0, t));
            }, 0);
            w.bytes(body, 1);
            const inner = [38, ...be(w.b.length + 17, 4), 1, ...Array(10).fill(0), ...w.b, 40];
            const compressed = fromBase64(h.crypto.gzip(toBase64(inner, h)), h);
            // prettier-ignore
            const out = [
                19, 0, 0, 0, 0, ...be(2, 2), ...be(65281, 2), ...be(cmd, 2), 0, 0, ...be(reqid, 8), ...be(531, 4),
                ...be(10012, 4), ...Array(8).fill(0), ...utf8(id), 1, ...be(302070, 4), ...Array(6).fill(0), 0, 0,
                0, 0, 0, ...be(inner.length, 4), ...compressed, 3,
            ];
            out.splice(1, 4, ...be(out.length, 4));
            return out;
        }
        function unwrap(bytes, h) {
            if (bytes.length < 90 || bytes[0] !== 19 || bytes[bytes.length - 1] !== 3)
                throw new Error("Invalid QMF response");
            const length = new R(bytes.slice(1, 5)).num(4, false);
            if (length !== bytes.length) throw new Error("QMF length mismatch");
            const flags = new R(bytes.slice(21, 25)).num(4, false);
            let payload = bytes.slice(89, -1);
            if (flags & 2) payload = fromBase64(h.crypto.gunzip(toBase64(payload, h)), h);
            if (payload[0] !== 38 || payload[payload.length - 1] !== 40) throw new Error("Invalid QMF inner payload");
            const root = new R(payload.slice(16, -1)).struct();
            if (!Array.isArray(root[1])) throw new Error("Missing JCE body");
            return new R(root[1]).struct();
        }
        function playbackQua(w, idObj) {
            w.string("3.5.8.23890", 0);
            w.string("23890", 1);
            [1125, 2436, 5].forEach((v, i) => w.number(v, i + 2));
            w.string("sysver=ios27.2&device=iPhone&modify_time=&lang=zh_CN", 5);
            w.number(1, 6);
            w.number(0, 7);
            w.number(0, 8);
            w.string("50001", 9);
            for (let i = 10; i < 15; i++) w.string("", i);
            w.struct((s) => {
                s.number(0, 0);
                s.number(0, 1);
                s.string("", 2);
            }, 15);
            w.string(idObj.tag20, 16);
            w.string("", 17);
            w.string("", 18);
            w.string(idObj.tag20, 20);
            w.string("Unknown iPhone", 21);
            w.number(1, 22);
            w.number(0, 23);
            w.number(1, 24);
            w.number(0, 25);
            w.number(0, 26);
            w.string("", 27);
            w.string("", 28);
            w.string(idObj.tag29, 29);
        }
        function validIdentity(idObj) {
            return idObj && typeof idObj.guid === "string" && /^[0-9a-f]{32}$/.test(idObj.guid) &&
                typeof idObj.tag20 === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idObj.tag20) &&
                typeof idObj.tag29 === "string" && /^[0-9a-f]{36}$/.test(idObj.tag29);
        }
        function wrapPlayback(body, idObj, reqid, h) {
            if (!Array.isArray(body) || !validIdentity(idObj))
                throw new Error("Invalid JCE playback identity or body");
            const w = new W();
            w.struct((s) => {
                s.number(reqid, 0);
                s.number(25312, 1);
                s.struct((v) => playbackQua(v, idObj), 2);
                s.string("1200013", 3);
                s.string(idObj.guid, 4);
                [8, 9, 10].forEach((t) => s.number(0, t));
                s.struct((v) => v.number(1, 0), 12);
            }, 0);
            w.bytes(body, 1);
            w.struct((s) => s.number(0, 0), 2);
            const inner = [38, ...be(w.b.length + 17, 4).reverse(), 1, ...Array(10).fill(0), ...w.b, 40];
            const compressed = fromBase64(h.crypto.gzip(toBase64(inner, h)), h);
            const out = [
                19, 0, 0, 0, 0, ...be(2, 2), ...be(65281, 2), ...be(25312, 2), 0, 0,
                ...be(reqid, 8), ...be(531, 4), ...be(10012, 4), ...Array(8).fill(0),
                ...utf8(idObj.guid), 1, ...be(302070, 4), ...Array(6).fill(0), 0, 0,
                0, 0, 0, ...be(inner.length, 4), ...compressed, 3,
            ];
            out.splice(1, 4, ...be(out.length, 4));
            return out;
        }
        function playbackCandidates(url) {
            if (typeof url !== "string") return [];
            if (!PLAYBACK_PRIMARY_HOST.test(url)) return [url];
            return [url, url.replace(PLAYBACK_PRIMARY_HOST, "$1bktlivecloud-playback-cdn$2")];
        }
        function initIdentity(h) {
            const hex = (v, n) => typeof v === "string" && new RegExp("^[a-f0-9]{" + n + "}$", "i").test(v);
            const uuid = (v) => typeof v === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
            try {
                const raw = h.storage.get("liveinfo-identity");
                const saved = typeof raw === "string" ? JSON.parse(raw) : raw;
                if (saved && hex(saved.guid, 32) && uuid(saved.tag20) && hex(saved.tag29, 36)) {
                    guid = saved.guid.toLowerCase();
                    return { guid, tag20: saved.tag20.toUpperCase(), tag29: saved.tag29.toLowerCase() };
                }
            } catch (_) { /* Optional full identity read. */ }
            let legacy = null;
            try { legacy = h.storage.get("jce-guid"); } catch (_) { /* Optional legacy read. */ }
            guid = hex(legacy, 32) ? legacy.toLowerCase() : h.randomHex(16).toLowerCase();
            try { if (!hex(legacy, 32)) h.storage.set("jce-guid", guid); } catch (_) { /* Ignore storage error. */ }
            const id = h.randomHex(16).toLowerCase();
            const tag20 = (id.slice(0, 8) + "-" + id.slice(8, 12) + "-4" + id.slice(13, 16) + "-" +
                ((parseInt(id[16], 16) & 3) | 8).toString(16) + id.slice(17, 20) + "-" + id.slice(20)).toUpperCase();
            const full = { guid, tag20, tag29: h.randomHex(18).toLowerCase() };
            try { h.storage.set("liveinfo-identity", JSON.stringify(full)); } catch (_) { /* Ignore storage error. */ }
            return full;
        }
        function sleepNamed(timerName, ms) {
            if (!(ms > 0) || !host?.scheduler) return Promise.resolve();
            if (typeof host.scheduler.every === "function" && typeof host.scheduler.cancel === "function") {
                return new Promise((done) => {
                    host.scheduler.every(timerName, Math.max(1000, Math.ceil(ms)), () => {
                        host.scheduler.cancel(timerName);
                        done();
                    });
                });
            }
            return typeof host.scheduler.sleep === "function" ? host.scheduler.sleep(ms) : Promise.resolve();
        }
        function cooldownRemainingMs() {
            return Math.max(0, PLAYBACK_COOLDOWN_MS - (host.now() - lastPlaybackSuccessAt));
        }
        function cancelGateWaiter(message) {
            if (host?.scheduler?.cancel) host.scheduler.cancel(GATE_TIMER);
            if (!gateWaiter) return;
            const current = gateWaiter;
            gateWaiter = null;
            const err = new Error(message || "Superseded by newer playback request");
            err.status = 499;
            current.reject(err);
        }
        function armGateTimer(delayMs) {
            if (!gateWaiter) return;
            const waitMs = Math.max(1000, Math.ceil(delayMs) + 50);
            if (host?.scheduler?.every && host?.scheduler?.cancel) {
                host.scheduler.every(GATE_TIMER, waitMs, () => {
                    host.scheduler.cancel(GATE_TIMER);
                    if (!gateWaiter) return;
                    const ready = gateWaiter;
                    gateWaiter = null;
                    ready.resolve();
                });
            } else if (host?.scheduler?.sleep) {
                const token = gateWaiter.ticket;
                host.scheduler.sleep(waitMs).then(() => {
                    if (gateWaiter && gateWaiter.ticket === token) {
                        const ready = gateWaiter;
                        gateWaiter = null;
                        ready.resolve();
                    }
                });
            } else {
                const ready = gateWaiter;
                gateWaiter = null;
                ready.resolve();
            }
        }
        function supersedeInteractive() {
            const ticket = ++interactiveTicket;
            cancelGateWaiter("Superseded by newer playback request");
            return ticket;
        }
        function waitInteractiveGate(ticket) {
            if (ticket !== interactiveTicket) {
                const err = new Error("Superseded by newer playback request");
                err.status = 499;
                return Promise.reject(err);
            }
            const remaining = cooldownRemainingMs();
            if (!inFlight && remaining <= 0) return Promise.resolve();
            return new Promise((resolveGate, rejectGate) => {
                gateWaiter = { ticket, resolve: resolveGate, reject: rejectGate };
                // If an earlier JCE HTTP request is currently in flight, its finally block will arm the exact post-response cooldown.
                if (!inFlight) armGateTimer(remaining);
            });
        }
        // ---- 请求一次播放地址 ----
        async function sendPlaybackRequest(bodyBytes) {
            const cooldownWait = cooldownRemainingMs();
            if (cooldownWait > 0) await sleepNamed(PACING_TIMER, cooldownWait);
            const reqid = host.now() & 2147483647;
            const packet = validIdentity(identity)
                ? wrapPlayback(bodyBytes, identity, reqid, host)
                : wrap(bodyBytes, guid, reqid, host);
            const response = await host.http.request({
                url: "https://jacc.ysp.cctv.cn",
                method: "POST",
                headers: { "Content-Type": "application/octet-stream" },
                body: toBase64(packet, host),
                bodyEncoding: "base64",
                responseEncoding: "base64",
                timeoutSeconds: 15,
            });
            lastRequestAt = host.now();
            if (response.status < 200 || response.status >= 300) throw new Error("JCE HTTP " + response.status);
            return unwrap(fromBase64(response.body, host), host);
        }
        async function request(channel, start, end) {
            const w = new W();
            w.string(channel.livePID, 0);
            w.string(channel.channelID, 1);
            w.number(start, 2);
            w.number(end, 3);
            w.string(channel.definition || "fhd", 4);
            let value = await sendPlaybackRequest(w.b);
            if (value[0] === 35005) {
                await sleepNamed(PACING_TIMER, PLAYBACK_COOLDOWN_MS);
                value = await sendPlaybackRequest(w.b);
            }
            if (value[0] !== undefined && value[0] !== 0) throw new Error("JCE business code " + value[0]);
            lastPlaybackSuccessAt = host.now();
            const url = value[2];
            if (typeof url !== "string" || !/^https?:\/\//.test(url)) throw new Error("JCE returned no manifest");
            if (/^https?:\/\/liverecord\.video\.cloud\.cctv\.com(?:[/:]|$)/i.test(url))
                throw new Error("JCE returned an unavailable CDN host");
            return {
                url,
                candidates: playbackCandidates(url),
                headers: validIdentity(identity)
                    ? { "User-Agent": "qqlive", UID: identity.guid }
                    : { "User-Agent": "Mozilla/5.0" },
                source: "JCE",
                quality: channel.definition || "fhd",
                expiresAt: host.now() / 1000 + 60,
                resolutionVerified: false,
            };
        }
        // ---- 频道目录：JCE 25328（每个频道的直播 LiveID / 流编号都在这里）----
        const DIRECTORY_TTL = 6 * 3600 * 1000;
        // 宿主 storage.set 存的是 JSON.stringify 的结果，get 回来的是文本而不是对象
        //（对象还可能被再包一层字符串）；不认文本的话持久化的目录缓存永远不会命中。
        function storedJSON(key) {
            let value = h.storage.get(key);
            for (let i = 0; i < 2 && typeof value === "string"; i++) {
                try {
                    value = JSON.parse(value);
                } catch (_) {
                    break;
                }
            }
            return value && typeof value === "object" ? value : null;
        }
        async function directory() {
            const now = host.now();
            if (directoryCache && now - directoryAt < DIRECTORY_TTL) return directoryCache;
            try {
                const saved = storedJSON("channel-directory-v2");
                if (saved && saved.v === 2 && typeof saved.at === "number" && now - saved.at < DIRECTORY_TTL && Array.isArray(saved.list)) {
                    directoryCache = saved;
                    directoryAt = saved.at;
                    return saved;
                }
            } catch (_) { /* Optional cache read. */ }
            const w = new W();
            w.string("1", 0);
            const reqid = now & 2147483647;
            const packet = wrap(w.b, guid, reqid, host, 25328);
            const response = await host.http.request({
                url: "https://jacc.ysp.cctv.cn",
                method: "POST",
                headers: { "Content-Type": "application/octet-stream" },
                body: toBase64(packet, host),
                bodyEncoding: "base64",
                responseEncoding: "base64",
                timeoutSeconds: 15,
            });
            if (response.status < 200 || response.status >= 300) throw new Error("JCE directory HTTP " + response.status);
            const root = unwrap(fromBase64(response.body, host), host);
            const list = [];
            for (const arr of [root[0], root[1]]) {
                if (!Array.isArray(arr)) continue;
                for (const item of arr) {
                    if (!item || typeof item !== "object") continue;
                    const stream = item[4] && typeof item[4] === "object" ? item[4] : {};
                    list.push({
                        pid: typeof item[0] === "string" ? item[0] : "",
                        name: typeof item[17] === "string" ? item[17] : "",
                        streamId: typeof stream[0] === "string" ? stream[0] : "",
                        liveId: typeof stream[3] === "string" ? stream[3] : "",
                        // definitionType=3 才支持高码率投屏；卫视类是 0，device 接口会返回 2032。
                        cast: stream[4] === 3,
                    });
                }
            }
            if (!list.length) throw new Error("JCE directory returned no channels");
            const value = { v: 2, at: now, list: list };
            directoryCache = value;
            directoryAt = now;
            try { host.storage.set("channel-directory-v2", value); } catch (_) { /* Optional cache write. */ }
            return value;
        }
        // 服务入口调用：排队串行，控制请求频率。
        function resolve(channel, start, end) {
            const task = flow.then(async () => {
                inFlight = true;
                try {
                    const wait = 700 + Math.floor(Math.random() * 100) - (host.now() - lastRequestAt);
                    if (wait > 0) await sleepNamed(PACING_TIMER, wait);
                    return await request(channel, start, end);
                } finally {
                    inFlight = false;
                    lastRequestAt = host.now();
                    if (gateWaiter) {
                        const rem = cooldownRemainingMs();
                        armGateTimer(rem > 0 ? rem : 1000);
                    }
                }
            });
            flow = task.then(
                () => undefined,
                () => undefined,
            );
            return task;
        }
        // ---- 导出给服务入口 ----
        return {
            start: (h) => {
                host = h;
                lastRequestAt = -Infinity;
                lastPlaybackSuccessAt = -Infinity;
                inFlight = false;
                interactiveTicket = 0;
                gateWaiter = null;
                identity = initIdentity(h);
            },
            stop: () => {
                cancelGateWaiter("Service stopped");
                if (host?.scheduler?.cancel) host.scheduler.cancel(PACING_TIMER);
            },
            supersedeInteractive,
            waitInteractiveGate,
            resolve,
            directory,
            // 仅供测试。
            testing: { W, R, wrap, wrapPlayback, playbackCandidates, unwrap, toBase64, fromBase64 },
        };
    }

    /*
     * ⑤ 频道表 createChannelTable() —— 纯数据，Device / BK / JCE 和服务入口共用。
     *
     */
    function createChannelTable() {
        // ---- 频道：id、名称、分组、台标、清晰度；channelID / livePID 是 BK 与 JCE 请求用的上游编号 ----
        // aliases：频道别名 → 正式 id（例如 "zhejiangws" → "zjws"）。
        var METADATA = {
            "channels": [
                {
                    "id": "cctv1",
                    "name": "CCTV-1 综合",
                    "group": "央视",
                    "channelID": "2024078201",
                    "livePID": "600001859",
                    "definition": "fhd",
                    "tvgID": "CCTV1",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv1.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv2",
                    "name": "CCTV-2 财经",
                    "group": "央视",
                    "channelID": "2024075401",
                    "livePID": "600001800",
                    "definition": "fhd",
                    "tvgID": "CCTV2",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv2.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv3",
                    "name": "CCTV-3 综艺",
                    "group": "央视",
                    "channelID": "2024068501",
                    "livePID": "600001801",
                    "definition": "fhd",
                    "tvgID": "CCTV3",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv3.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv4",
                    "name": "CCTV-4 中文国际",
                    "group": "央视",
                    "channelID": "2029797101",
                    "livePID": "600001814",
                    "definition": "fhd",
                    "tvgID": "CCTV4",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv4.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv5",
                    "name": "CCTV-5 体育",
                    "group": "央视",
                    "channelID": "2024078401",
                    "livePID": "600001818",
                    "definition": "fhd",
                    "tvgID": "CCTV5",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv5.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv5p",
                    "name": "CCTV-5+ 体育赛事",
                    "group": "央视",
                    "channelID": "2024078001",
                    "livePID": "600001817",
                    "definition": "fhd",
                    "tvgID": "CCTV5+",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv5p.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv6",
                    "name": "CCTV-6 电影",
                    "group": "央视",
                    "channelID": "2013693901",
                    "livePID": "600108442",
                    "definition": "fhd",
                    "tvgID": "CCTV6",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv6.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv7",
                    "name": "CCTV-7 国防军事",
                    "group": "央视",
                    "channelID": "2024072001",
                    "livePID": "600004092",
                    "definition": "fhd",
                    "tvgID": "CCTV7",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv7.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv8",
                    "name": "CCTV-8 电视剧",
                    "group": "央视",
                    "channelID": "2029793001",
                    "livePID": "600001803",
                    "definition": "fhd",
                    "tvgID": "CCTV8",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv8.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv9",
                    "name": "CCTV-9 纪录",
                    "group": "央视",
                    "channelID": "2024078601",
                    "livePID": "600004078",
                    "definition": "fhd",
                    "tvgID": "CCTV9",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv9.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv10",
                    "name": "CCTV-10 科教",
                    "group": "央视",
                    "channelID": "2024078701",
                    "livePID": "600001805",
                    "definition": "fhd",
                    "tvgID": "CCTV10",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv10.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv11",
                    "name": "CCTV-11 戏曲",
                    "group": "央视",
                    "channelID": "2027248701",
                    "livePID": "600001806",
                    "definition": "fhd",
                    "tvgID": "CCTV11",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv11.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv12",
                    "name": "CCTV-12 社会与法",
                    "group": "央视",
                    "channelID": "2027248801",
                    "livePID": "600001807",
                    "definition": "fhd",
                    "tvgID": "CCTV12",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv12.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv13",
                    "name": "CCTV-13 新闻",
                    "group": "央视",
                    "channelID": "2029797201",
                    "livePID": "600001811",
                    "definition": "fhd",
                    "tvgID": "CCTV13",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv13.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv14",
                    "name": "CCTV-14 少儿",
                    "group": "央视",
                    "channelID": "2027248901",
                    "livePID": "600001809",
                    "definition": "fhd",
                    "tvgID": "CCTV14",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv14.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv15",
                    "name": "CCTV-15 音乐",
                    "group": "央视",
                    "channelID": "2027249001",
                    "livePID": "600001815",
                    "definition": "fhd",
                    "tvgID": "CCTV15",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv15.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv16",
                    "name": "CCTV-16 奥林匹克",
                    "group": "央视",
                    "channelID": "2027249101",
                    "livePID": "600098637",
                    "definition": "fhd",
                    "tvgID": "CCTV16",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv16.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv164k",
                    "name": "CCTV-16 4K",
                    "group": "央视",
                    "channelID": "2027249301",
                    "livePID": "600099502",
                    "definition": "fhd",
                    "tvgID": "CCTV16",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv164k.png",
                    "quality": "1080p候选",
                    "note": "频道名称不代表本原型可提供4K/8K；仅尝试BK live回退链路。",
                },
                {
                    "id": "cctv17",
                    "name": "CCTV-17 农业农村",
                    "group": "央视",
                    "channelID": "2027249401",
                    "livePID": "600001810",
                    "definition": "fhd",
                    "tvgID": "CCTV17",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv17.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cctv4k",
                    "name": "CCTV-4K 超高清",
                    "group": "央视",
                    "channelID": "2029810301",
                    "livePID": "600002264",
                    "definition": "fhd",
                    "tvgID": "CCTV4K",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv4k.png",
                    "quality": "1080p候选",
                    "note": "频道名称不代表本原型可提供4K/8K；仅尝试BK live回退链路。",
                },
                {
                    "id": "cctv8k",
                    "name": "CCTV-8K 超高清",
                    "group": "央视",
                    "channelID": "2026774101",
                    "livePID": "600156816",
                    "definition": "fhd",
                    "tvgID": "CCTV-8K",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cctv8k.png",
                    "quality": "1080p候选",
                    "note": "频道名称不代表本原型可提供4K/8K；仅尝试BK live回退链路。",
                },
                {
                    "id": "cgtn",
                    "name": "CGTN",
                    "group": "央视",
                    "channelID": "2024181701",
                    "livePID": "600014550",
                    "definition": "fhd",
                    "tvgID": "CGTN英语",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cgtn.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cgtnfr",
                    "name": "CGTN 法语",
                    "group": "央视",
                    "channelID": "2024181801",
                    "livePID": "600084704",
                    "definition": "fhd",
                    "tvgID": "CGTN法语",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cgtnfr.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cgtnru",
                    "name": "CGTN 俄语",
                    "group": "央视",
                    "channelID": "2024181901",
                    "livePID": "600084758",
                    "definition": "fhd",
                    "tvgID": "CGTN俄语",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cgtnru.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cgtnar",
                    "name": "CGTN 阿拉伯语",
                    "group": "央视",
                    "channelID": "2024182001",
                    "livePID": "600084782",
                    "definition": "fhd",
                    "tvgID": "CGTN阿语",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cgtnar.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cgtnes",
                    "name": "CGTN 西班牙语",
                    "group": "央视",
                    "channelID": "2024182101",
                    "livePID": "600084744",
                    "definition": "fhd",
                    "tvgID": "CGTN西语",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cgtnes.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cgtndoc",
                    "name": "CGTN 纪录",
                    "group": "央视",
                    "channelID": "2024182301",
                    "livePID": "600084781",
                    "definition": "fhd",
                    "tvgID": "CGTN纪录",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cgtndoc.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "bjws",
                    "name": "北京卫视",
                    "group": "卫视",
                    "channelID": "2024052703",
                    "livePID": "600002309",
                    "definition": "fhd",
                    "tvgID": "北京卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/bjws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "jsws",
                    "name": "江苏卫视",
                    "group": "卫视",
                    "channelID": "2024171103",
                    "livePID": "600002521",
                    "definition": "fhd",
                    "tvgID": "江苏卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/jsws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "dfws",
                    "name": "东方卫视",
                    "group": "卫视",
                    "channelID": "2024054503",
                    "livePID": "600002483",
                    "definition": "fhd",
                    "tvgID": "东方卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/dfws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "zjws",
                    "name": "浙江卫视",
                    "group": "卫视",
                    "channelID": "2024054703",
                    "livePID": "600002520",
                    "definition": "fhd",
                    "tvgID": "浙江卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/zjws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "hnws",
                    "name": "湖南卫视",
                    "group": "卫视",
                    "channelID": "2024054803",
                    "livePID": "600002475",
                    "definition": "fhd",
                    "tvgID": "湖南卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/hnws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "hbws",
                    "name": "湖北卫视",
                    "group": "卫视",
                    "channelID": "2024171203",
                    "livePID": "600002508",
                    "definition": "fhd",
                    "tvgID": "湖北卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/hbws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "gdws",
                    "name": "广东卫视",
                    "group": "卫视",
                    "channelID": "2024060903",
                    "livePID": "600002485",
                    "definition": "fhd",
                    "tvgID": "广东卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/gdws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "gxws",
                    "name": "广西卫视",
                    "group": "卫视",
                    "channelID": "2024060703",
                    "livePID": "600002509",
                    "definition": "fhd",
                    "tvgID": "广西卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/gxws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "hljws",
                    "name": "黑龙江卫视",
                    "group": "卫视",
                    "channelID": "2029797003",
                    "livePID": "600002498",
                    "definition": "fhd",
                    "tvgID": "黑龙江卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/hljws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "hainanws",
                    "name": "海南卫视",
                    "group": "卫视",
                    "channelID": "2024055603",
                    "livePID": "600002506",
                    "definition": "fhd",
                    "tvgID": "海南卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/hainanws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cqws",
                    "name": "重庆卫视",
                    "group": "卫视",
                    "channelID": "2024061103",
                    "livePID": "600002531",
                    "definition": "fhd",
                    "tvgID": "重庆卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cqws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "szws",
                    "name": "深圳卫视",
                    "group": "卫视",
                    "channelID": "2024061303",
                    "livePID": "600002481",
                    "definition": "fhd",
                    "tvgID": "深圳卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/szws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "scws",
                    "name": "四川卫视",
                    "group": "卫视",
                    "channelID": "2024061403",
                    "livePID": "600002516",
                    "definition": "fhd",
                    "tvgID": "四川卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/scws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "henanws",
                    "name": "河南卫视",
                    "group": "卫视",
                    "channelID": "2029797303",
                    "livePID": "600002525",
                    "definition": "fhd",
                    "tvgID": "河南卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/henanws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "dnws",
                    "name": "东南卫视",
                    "group": "卫视",
                    "channelID": "2024061503",
                    "livePID": "600002484",
                    "definition": "fhd",
                    "tvgID": "东南卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/dnws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "gzws",
                    "name": "贵州卫视",
                    "group": "卫视",
                    "channelID": "2024061603",
                    "livePID": "600002490",
                    "definition": "fhd",
                    "tvgID": "贵州卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/gzws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "jxws",
                    "name": "江西卫视",
                    "group": "卫视",
                    "channelID": "2024061703",
                    "livePID": "600002503",
                    "definition": "fhd",
                    "tvgID": "江西卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/jxws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "lnws",
                    "name": "辽宁卫视",
                    "group": "卫视",
                    "channelID": "2024171303",
                    "livePID": "600002505",
                    "definition": "fhd",
                    "tvgID": "辽宁卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/lnws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "ahws",
                    "name": "安徽卫视",
                    "group": "卫视",
                    "channelID": "2024171403",
                    "livePID": "600002532",
                    "definition": "fhd",
                    "tvgID": "安徽卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/ahws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "hebws",
                    "name": "河北卫视",
                    "group": "卫视",
                    "channelID": "2024171503",
                    "livePID": "600002493",
                    "definition": "fhd",
                    "tvgID": "河北卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/hebws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "sdws",
                    "name": "山东卫视",
                    "group": "卫视",
                    "channelID": "2029787903",
                    "livePID": "600002513",
                    "definition": "fhd",
                    "tvgID": "山东卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/sdws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "tjws",
                    "name": "天津卫视",
                    "group": "卫视",
                    "channelID": "2019927003",
                    "livePID": "600152137",
                    "definition": "fhd",
                    "tvgID": "天津卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/tjws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "jlws",
                    "name": "吉林卫视",
                    "group": "卫视",
                    "channelID": "2025561503",
                    "livePID": "600190405",
                    "definition": "fhd",
                    "tvgID": "吉林卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/jlws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "saxws",
                    "name": "陕西卫视",
                    "group": "卫视",
                    "channelID": "2029795103",
                    "livePID": "600190400",
                    "definition": "fhd",
                    "tvgID": "陕西卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/saxws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "nxws",
                    "name": "宁夏卫视",
                    "group": "卫视",
                    "channelID": "2025608503",
                    "livePID": "600190737",
                    "definition": "fhd",
                    "tvgID": "宁夏卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/nxws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "nmgws",
                    "name": "内蒙古卫视",
                    "group": "卫视",
                    "channelID": "2025561203",
                    "livePID": "600190401",
                    "definition": "fhd",
                    "tvgID": "内蒙古卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/nmgws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "ynws",
                    "name": "云南卫视",
                    "group": "卫视",
                    "channelID": "2025561303",
                    "livePID": "600190402",
                    "definition": "fhd",
                    "tvgID": "云南卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/ynws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "shanxiws",
                    "name": "山西卫视",
                    "group": "卫视",
                    "channelID": "2025560803",
                    "livePID": "600190407",
                    "definition": "fhd",
                    "tvgID": "山西卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/shanxiws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "gsws",
                    "name": "甘肃卫视",
                    "group": "卫视",
                    "channelID": "2025561703",
                    "livePID": "600190408",
                    "definition": "fhd",
                    "tvgID": "甘肃卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/gsws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "qhws",
                    "name": "青海卫视",
                    "group": "卫视",
                    "channelID": "2025559103",
                    "livePID": "600190406",
                    "definition": "fhd",
                    "tvgID": "青海卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/qhws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "xizangws",
                    "name": "西藏卫视",
                    "group": "卫视",
                    "channelID": "2025558003",
                    "livePID": "600190403",
                    "definition": "fhd",
                    "tvgID": "西藏卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/xizangws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "xjws",
                    "name": "新疆卫视",
                    "group": "卫视",
                    "channelID": "2050898603",
                    "livePID": "600152138",
                    "definition": "fhd",
                    "tvgID": "新疆卫视",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/xjws.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "cetv1",
                    "name": "CETV-1",
                    "group": "卫视",
                    "channelID": "2022823801",
                    "livePID": "600171827",
                    "definition": "fhd",
                    "tvgID": "CETV1",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/cetv1.png",
                    "quality": "1080p候选",
                    "note": "",
                },
                {
                    "id": "guoxue",
                    "name": "国学频道",
                    "group": "卫视",
                    "channelID": "2029360403",
                    "livePID": "600213139",
                    "definition": "fhd",
                    "tvgID": "国学",
                    "logo": "https://raw.giteeusercontent.com/mytv-android/myTVlogo/raw/main/img/guoxue.png",
                    "quality": "1080p候选",
                    "note": "",
                },
            ],
            "aliases": {
                "anhuiws": "ahws",
                "beijingws": "bjws",
                "cctv16hd": "cctv16",
                "cctv5plus": "cctv5p",
                "cgtnalaboyu": "cgtnar",
                "cgtneyu": "cgtnru",
                "cgtnfayu": "cgtnfr",
                "cgtnwaiyujilu": "cgtndoc",
                "cgtnxibanyayu": "cgtnes",
                "chongqingws": "cqws",
                "dongfangws": "dfws",
                "fujiandongnanws": "dnws",
                "guangdongws": "gdws",
                "guangxiws": "gxws",
                "guizhouws": "gzws",
                "hebeiws": "hebws",
                "heilongjiangws": "hljws",
                "hubeiws": "hbws",
                "hunanws": "hnws",
                "jiangsuws": "jsws",
                "jiangxiws": "jxws",
                "jilinws": "jlws",
                "liaoningws": "lnws",
                "neimengguws": "nmgws",
                "ningxiaws": "nxws",
                "qinghaiws": "qhws",
                "shandongws": "sdws",
                "shannxiws": "saxws",
                "shenzhenws": "szws",
                "sichuanws": "scws",
                "tianjinws": "tjws",
                "xinjiangws": "xjws",
                "yunnanws": "ynws",
                "zhejiangws": "zjws",
            },
        };

        const CATCHUP_IDS = new Set([
            "ahws", "bjws", "cctv1", "cctv10", "cctv13", "cctv2", "cctv3", "cctv4", "cctv5", "cctv5p", "cctv6",
            "cctv7", "cctv8", "cctv8k", "cctv9", "cetv1", "cgtn", "cgtnar", "cgtndoc", "cgtnes", "cgtnfr", "cgtnru",
            "cqws", "dfws", "dnws", "gdws", "gsws", "guoxue", "gxws", "gzws", "hainanws", "hbws", "hebws",
            "henanws", "hljws", "hnws", "jlws", "jsws", "jxws", "lnws", "nmgws", "nxws", "qhws", "saxws", "scws",
            "sdws", "shanxiws", "szws", "tjws", "xizangws", "xjws", "ynws", "zjws",
        ]);
        const byID = Object.create(null);
        METADATA.channels.forEach(function (channel) {
            byID[channel.id] = channel;
        });

        return {
            list: METADATA.channels,
            // 频道 id 或别名（不区分大小写）→ 频道对象；找不到返回 null。
            find: function (raw) {
                var key = String(raw || "").toLowerCase();
                key = METADATA.aliases[key] || key;
                return byID[key] || null;
            },
            catchup: CATCHUP_IDS,
        };
    }

})(globalThis);
