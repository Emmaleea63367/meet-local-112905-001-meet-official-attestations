# 竞赛成绩封榜前的裁判身份与签认接续

用于竞赛成绩交接的实名登记、岗位表、计分单与本地公示接件端。 资料、人名、联络字段和所有服务均为本地合成。

## 联调使用

使用 Node.js 22。使用 Node.js 标准库，无需联网安装。 执行 `npm test` 核对合成资料、联调端和实际提供的协议样本。

执行 `npm run partner` 启动协作方资料端，监听本机 3200 端口。启动时可用 PORT 改端口。`GET /` 列出资料表，`GET /data/:table` 返回指定表的原始行与演练时钟约定。同样的资料保存在 `data/exchange.json`，供不运行 HTTP 时直接读取。每张表的 id 只在该来源内识别记录。

执行 `npm run identity -- reg-a7 local-desk-check 35` 查看合成身份来源的一份签名回执。回执和临时公钥属于同一次联调。进程内需要生成连续交互时可使用同一个 `staffDirectory()`。

资料端还提供 `POST /submissions/:id` 和 `GET /submissions/:id`，使用请求业务编号递交和查接件。相同编号重递相同报文取得原回执，报文不同返回 409。同一进程中的回执可以回查，关停后开始新一轮联调。请求头 `x-local-delivery` 为 `lost-before` 时模拟保存前断开，`lost-after` 时模拟保存后不返回结果。默认正常接件。这些回执仅是独立协作方的传输事实。

## 资料约定

person 是经竞赛登记处向机构确认的自然人编号，机构加 subject 是本人登录来源键。identities 中同一 person 的两条记录是两个独立登录入口。
appointments 以 unit、seat、person 和区间记录岗位。start/end 为左闭右开有效时段。kind 为 regular 或 substitute。replacement 生效时刻是候补实际承接时间。资格更正指明 appointment 和业务生效时刻，received 指中心收到事实的时刻，两者可能不同。
scorecards 是计分台修订。revision 在单元内递增，points 和 penalty 为公开计分事实，memo 是内部备注。官方栏目还使用 entries 中的 entry 编号和 displayName，净成绩为 points 减 penalty，按净成绩降序，同分保留并列。
公示端使用 submissions 接件通道。业务键 publicationId 对应一次完整的榜单报送，报文载明 unit、公开版本和榜单条目。回执只代表公示端已保存报文。公示端不判断裁判、成绩版本或仲裁状态。
独立登录来源的本地模拟器输出 EdDSA 签名回执和公钥，aud 为 local-sport-desk，challenge 为哪次登录，at 与 exp 为演练时刻，strength 为该来源确认的核验等级。它只模拟已登记主体的认证响应。公钥随独立的联调来源登记，不从待核验回执里自取。
