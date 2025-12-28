frappe.pages['users_management'].on_page_load = function (wrapper) {
    let page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'User Management',
        single_column: true
    });
    // Make the UI look cleaner
    page.main.addClass('frappe-card');
    page.body.css('padding', '20px');

    let $container = $(`<div class="user-management-dashboard"></div>`).appendTo(page.body);

    // Initial Skeleton / Structure
    let html = `
        <div class="row mb-4">
            <div class="col-md-3">
                <div class="stats_box p-3 bg-light rounded text-center">
                    <h4 id="total_users" class="text-primary font-weight-bold">0</h4>
                    <span class="text-muted">Total Users</span>
                </div>
            </div>
            <div class="col-md-3">
                <div class="stats_box p-3 bg-light rounded text-center">
                    <h4 id="enabled_users" class="text-success font-weight-bold">0</h4>
                    <span class="text-muted">Enabled</span>
                </div>
            </div>
            <div class="col-md-3">
                <div class="stats_box p-3 bg-light rounded text-center">
                    <h4 id="disabled_users" class="text-danger font-weight-bold">0</h4>
                    <span class="text-muted">Disabled</span>
                </div>
            </div>
            <div class="col-md-3">
                <div class="stats_box p-3 bg-light rounded text-center">
                    <h4 id="online_users" class="text-info font-weight-bold">0</h4>
                    <span class="text-muted">Online Now</span>
                </div>
            </div>
        </div>

        <div class="row d-flex align-items-center mb-3">
            <div class="col-md-6 d-flex align-items-center">
                <input type="text" id="user_search" class="form-control mr-3" placeholder="Search by name or email..." style="max-width:300px;">
                <select id="status_filter" class="form-control mr-3" style="max-width:150px;">
                    <option value="all">All Statuses</option>
                    <option value="1">Enabled</option>
                    <option value="0">Disabled</option>
                </select>
                <select id="online_filter" class="form-control" style="max-width:150px;">
                    <option value="all">All Sessions</option>
                    <option value="online">Online Only</option>
                    <option value="offline">Offline Only</option>
                </select>
            </div>
            <div class="col-md-6 text-right">
                <button class="btn btn-default btn-sm mr-2" id="btn_select_all">
                    Select All
                </button>
                <button class="btn btn-default btn-sm" id="btn_refresh">
                    <i class="fa fa-refresh"></i> Refresh
                </button>
            </div>
        </div>

        <div class="table-responsive shadow-sm" style="border-radius: 8px; border: 1px solid #ebebec;">
            <table class="table table-hover mb-0">
                <thead class="bg-light">
                    <tr>
                        <th width="40" class="text-center">
                            <input type="checkbox" id="check_all">
                        </th>
                        <th>User</th>
                        <th>Email</th>
                        <th class="text-center">Status</th>
                        <th class="text-center">Session</th>
                        <th class="text-center">Last Login</th>
                        <th class="text-center" width="100">Action</th>
                    </tr>
                </thead>
                <tbody id="user_table_body">
                    <tr><td colspan="7" class="text-center p-4 text-muted">Loading...</td></tr>
                </tbody>
            </table>
        </div>

        <div class="page-footer-actions mt-4 text-right">
            <button class="btn btn-warning mr-2" id="logout_selected">
                <i class="fa fa-power-off"></i> Force Logout Selected
            </button>
            <button class="btn btn-danger mr-2" id="disable_selected">
                Disable Selected
            </button>
            <button class="btn btn-success" id="enable_selected">
                Enable Selected
            </button>
        </div>
    `;

    $container.html(html);

    // State
    let all_users = [];
    let auto_refresh_interval = null;

    // Load Data
    load_user_list();

    // Event Listeners
    bind_events();

    // Auto-refresh every 30 seconds
    auto_refresh_interval = setInterval(function () {
        load_user_list();
    }, 30000);

    function load_user_list() {
        $("#user_table_body").html('<tr><td colspan="5" class="text-center p-4 text-muted"><i class="fa fa-spinner fa-spin"></i> Loading users...</td></tr>');

        frappe.call({
            method: "itg.itg_local.page.users_management.get_users",
            callback: function (r) {
                if (r.message) {
                    all_users = r.message;
                    filter_and_render_users();
                    update_stats();
                } else {
                    $("#user_table_body").html('<tr><td colspan="7" class="text-center p-4 text-muted">No users found.</td></tr>');
                }
            }
        });
    }

    function filter_and_render_users() {
        let search_val = $("#user_search").val().toLowerCase();
        let status_val = $("#status_filter").val();
        let online_val = $("#online_filter").val();

        let filtered = all_users.filter(u => {
            // 1. Filter by Search
            const matches_search =
                (u.full_name && u.full_name.toLowerCase().includes(search_val)) ||
                (u.email && u.email.toLowerCase().includes(search_val));

            // 2. Filter by Status
            let matches_status = true;
            if (status_val !== 'all') {
                if (status_val === '1') {
                    matches_status = !!u.enabled;
                } else {
                    matches_status = !u.enabled;
                }
            }

            // 3. Filter by Online Status
            let matches_online = true;
            if (online_val === 'online') {
                matches_online = u.has_active_session;
            } else if (online_val === 'offline') {
                matches_online = !u.has_active_session;
            }

            return matches_search && matches_status && matches_online;
        });

        render_users(filtered);
    }

    function render_users(users_to_render) {
        let tbody = $("#user_table_body");
        tbody.empty();

        if (users_to_render.length === 0) {
            tbody.html('<tr><td colspan="7" class="text-center p-4 text-muted">No users matching search.</td></tr>');
            return;
        }

        users_to_render.forEach(u => {
            let avatar = frappe.get_avatar(u.user_image, u.full_name);
            let status_badge = u.enabled
                ? `<span class="badge badge-success">Enabled</span>`
                : `<span class="badge badge-danger">Disabled</span>`;

            // Session Status Badge
            let session_badge = '';
            if (u.has_active_session) {
                session_badge = `<span class="badge badge-success" title="${u.session_count} active session(s)">
                    <i class="fa fa-circle"></i> Online (${u.session_count})
                </span>`;
            } else {
                session_badge = `<span class="badge badge-secondary">
                    <i class="fa fa-circle-o"></i> Offline
                </span>`;
            }

            // Last Login
            let last_login = u.last_login
                ? `<span class="text-muted small">${frappe.datetime.str_to_user(u.last_login)}</span>`
                : `<span class="text-muted small">Never</span>`;

            let is_me = u.name === frappe.session.user;
            let checkbox_html = is_me
                ? `<input type="checkbox" disabled title="You cannot disable yourself">`
                : `<input type="checkbox" class="user_chk" value="${u.name}">`;

            let user_link = `/app/user/${u.name}`;

            let name_html = is_me
                ? `${u.full_name} <span class="text-muted small">(You)</span>`
                : `<a href="${user_link}" class="text-dark">${u.full_name}</a>`;

            let kick_btn = (is_me || !u.enabled)
                ? ''
                : `<button class="btn btn-xs btn-outline-danger btn-kick" data-user="${u.name}" title="Force Logout (Kick)">
                     <i class="fa fa-power-off"></i>
                   </button>`;

            let row = `
                <tr>
                    <td class="text-center align-middle">
                        ${checkbox_html}
                    </td>
                    <td class="align-middle">
                        <div class="d-flex align-items-center">
                            <div class="mr-2">${avatar}</div>
                            <div class="font-weight-bold">${name_html}</div>
                        </div>
                    </td>
                    <td class="align-middle text-muted">${u.email}</td>
                    <td class="text-center align-middle">${status_badge}</td>
                    <td class="text-center align-middle">${session_badge}</td>
                    <td class="text-center align-middle">${last_login}</td>
                    <td class="text-center align-middle">${kick_btn}</td>
                </tr>
            `;
            tbody.append(row);
        });
    }

    function update_stats() {
        let total = all_users.length;
        let enabled = all_users.filter(u => !!u.enabled).length;
        let disabled = total - enabled;
        let online = all_users.filter(u => u.has_active_session).length;

        $("#total_users").text(total);
        $("#enabled_users").text(enabled);
        $("#disabled_users").text(disabled);
        $("#online_users").text(online);
    }

    function bind_events() {
        // Search
        $("#user_search").on("keyup", function () {
            filter_and_render_users();
        });

        // Status Filter Change
        $("#status_filter").on("change", function () {
            filter_and_render_users();
        });

        // Online Filter Change
        $("#online_filter").on("change", function () {
            filter_and_render_users();
        });

        // Refresh
        $("#btn_refresh").click(function () {
            load_user_list();
            $("#user_search").val('');
            $("#status_filter").val('all');
            $("#online_filter").val('all');
            $("#check_all").prop('checked', false);
        });

        // Select All Button 
        $("#btn_select_all").click(function () {
            let all_checked = $(".user_chk:not(:disabled)").length === $(".user_chk:not(:disabled):checked").length;
            $(".user_chk:not(:disabled)").prop("checked", !all_checked);
        });

        // Check All Header Checkbox
        $("#check_all").change(function () {
            $(".user_chk:not(:disabled)").prop("checked", $(this).is(":checked"));
        });

        // Actions (Enable/Disable/Logout Selected)
        $("#disable_selected").click(() => perform_action("disable_users", "Disabled"));
        $("#enable_selected").click(() => perform_action("enable_users", "Enabled"));
        $("#logout_selected").click(() => perform_logout_action());

        // Force Logout Action (Single User)
        $(document).on('click', '.btn-kick', function () {
            let user_to_kick = $(this).data('user');
            if (user_to_kick === frappe.session.user) {
                frappe.show_alert({ message: 'You cannot force logout yourself.', indicator: 'orange' });
                return;
            }
            frappe.confirm(`Are you sure you want to <b>Force Logout</b> user: ${user_to_kick}?`, () => {
                frappe.call({
                    method: 'itg.itg_local.page.users_management.force_logout',
                    args: { user: user_to_kick },
                    freeze: true,
                    callback: function (r) {
                        if (r.message === 'success') {
                            frappe.show_alert({ message: `User ${user_to_kick} has been logged out.`, indicator: 'green' });
                        }
                    }
                });
            });
        });
    }

    function perform_action(method, action_name) {
        let selected = [];
        $(".user_chk:checked").each(function () {
            selected.push($(this).val());
        });

        if (selected.length === 0) {
            frappe.show_alert({ message: 'Please select at least one user', indicator: 'orange' });
            return;
        }

        frappe.confirm(`Are you sure you want to mark ${selected.length} users as <b>${action_name}</b>?`, () => {
            frappe.call({
                method: `itg.itg_local.page.users_management.${method}`,
                args: { users: selected },
                freeze: true,
                callback: function () {
                    frappe.show_alert({ message: `Users marked as ${action_name}`, indicator: 'green' });
                    load_user_list();
                    $("#check_all").prop("checked", false);
                }
            });
        });
    }

    function perform_logout_action() {
        let selected = [];
        $(".user_chk:checked").each(function () {
            selected.push($(this).val());
        });

        if (selected.length === 0) {
            frappe.show_alert({ message: 'Please select at least one user', indicator: 'orange' });
            return;
        }

        frappe.confirm(`Are you sure you want to <b>Force Logout</b> ${selected.length} selected users?`, () => {
            frappe.call({
                method: 'itg.itg_local.page.users_management.force_logout_multiple',
                args: { users: selected },
                freeze: true,
                callback: function (r) {
                    if (r.message && r.message.success > 0) {
                        frappe.show_alert({
                            message: `Successfully logged out ${r.message.success} user(s)`,
                            indicator: 'green'
                        });
                    }
                    if (r.message && r.message.skipped > 0) {
                        frappe.show_alert({
                            message: `Skipped ${r.message.skipped} user(s) (yourself or disabled)`,
                            indicator: 'orange'
                        });
                    }
                    $("#check_all").prop("checked", false);
                }
            });
        });
    }
};