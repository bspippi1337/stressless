using Microsoft.Extensions.Configuration;
using Microsoft.Web.WebView2.Core;
using System;
using System.Diagnostics;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;

namespace Stressless.Wpf;

public partial class MainWindow : Window
{
    private Process? _backend;
    private readonly HttpClient _http = new HttpClient();
    private readonly IConfiguration _cfg;

    public MainWindow()
    {
        InitializeComponent();
        _cfg = new ConfigurationBuilder()
            .SetBasePath(AppDomain.CurrentDomain.BaseDirectory)
            .AddJsonFile("appsettings.json", optional: true)
            .Build();

        BtnReload.Click += (_, __) => Browser.Reload();
        BtnDevtools.Click += (_, __) => Browser.CoreWebView2?.OpenDevToolsWindow();

        Loaded += async (_, __) => await BootAsync();
        Closing += (_, __) => StopBackend();
    }

    private async Task BootAsync()
    {
        // Start backend if configured
        var start = _cfg.GetValue("Backend:Start", true);
        if (start)
        {
            StartBackend();
            var ok = await WaitForBackendAsync();
            if (!ok)
            {
                MessageBox.Show("Backend did not become healthy in time.\nCheck console/logs.", "Stressless", MessageBoxButton.OK, MessageBoxImage.Warning);
            }
        }

        await InitWebViewAsync();
    }

    private void StartBackend()
    {
        try
        {
            var cmd = _cfg.GetValue<string>("Backend:Command") ?? "go";
            var args = _cfg.GetSection("Backend:Args").Get<string[]>() ?? Array.Empty<string>();
            var wd = _cfg.GetValue<string>("Backend:WorkingDirectory") ?? "";

            var psi = new ProcessStartInfo
            {
                FileName = cmd,
                Arguments = string.Join(" ", args),
                WorkingDirectory = string.IsNullOrWhiteSpace(wd) ? Environment.CurrentDirectory : wd,
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
            };

            _backend = new Process { StartInfo = psi, EnableRaisingEvents = true };
            _backend.OutputDataReceived += (_, e) => { if (e.Data != null) Debug.WriteLine("[backend] " + e.Data); };
            _backend.ErrorDataReceived += (_, e) => { if (e.Data != null) Debug.WriteLine("[backend-err] " + e.Data); };

            _backend.Start();
            _backend.BeginOutputReadLine();
            _backend.BeginErrorReadLine();
        }
        catch (Exception ex)
        {
            MessageBox.Show("Failed to start backend: " + ex.Message, "Stressless", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    private async Task<bool> WaitForBackendAsync()
    {
        var healthUrl = _cfg.GetValue<string>("Backend:HealthUrl") ?? "http://127.0.0.1:8080/api/presets";
        var waitMs = _cfg.GetValue("Backend:WaitMs", 20000);

        using var cts = new CancellationTokenSource(waitMs);
        while (!cts.IsCancellationRequested)
        {
            try
            {
                var res = await _http.GetAsync(healthUrl, cts.Token);
                if (res.IsSuccessStatusCode) return true;
            }
            catch { /* retry */ }

            try { await Task.Delay(400, cts.Token); } catch { }
        }
        return false;
    }

    private async Task InitWebViewAsync()
    {
        try
        {
            await Browser.EnsureCoreWebView2Async();
            Browser.CoreWebView2.Settings.AreDevToolsEnabled = true;
            Browser.CoreWebView2.Settings.AreDefaultContextMenusEnabled = true;

            var url = _cfg.GetValue<string>("Ui:Url") ?? "http://127.0.0.1:8080";
            Browser.Source = new Uri(url);
        }
        catch (Exception ex)
        {
            MessageBox.Show("WebView init failed: " + ex.Message, "Stressless", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    private void StopBackend()
    {
        try
        {
            if (_backend == null) return;
            if (_backend.HasExited) return;
            _backend.Kill(entireProcessTree: true);
        }
        catch { }
    }
}
