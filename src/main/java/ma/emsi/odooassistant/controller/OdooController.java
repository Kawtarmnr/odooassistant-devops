package ma.emsi.odooassistant.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import ma.emsi.odooassistant.dto.report.ReportResponse;
import ma.emsi.odooassistant.service.OdooQueryService;

@RestController
@RequestMapping("/api/odoo")
public class OdooController {

    private final OdooQueryService odooQueryService;

    public OdooController(OdooQueryService odooQueryService) {
        this.odooQueryService = odooQueryService;
    }

    @GetMapping("/dashboard")
    public ReportResponse dashboard(@RequestParam(required = false) String period,
                                    @RequestParam(required = false) String from,
                                    @RequestParam(required = false) String to) {
        return odooQueryService.dashboard(period, from, to);
    }

    @GetMapping("/sales/report")
    public ReportResponse salesReport(@RequestParam(required = false) String period,
                                      @RequestParam(required = false) String from,
                                      @RequestParam(required = false) String to) {
        return odooQueryService.salesReport(period, from, to);
    }

    @GetMapping("/sales/top-products")
    public ReportResponse topProducts(@RequestParam(defaultValue = "20") int limit,
                                      @RequestParam(required = false) String from,
                                      @RequestParam(required = false) String to) {
        return odooQueryService.topProducts(limit, from, to);
    }

    @GetMapping("/sales/top-customers")
    public ReportResponse topCustomers(@RequestParam(defaultValue = "20") int limit,
                                       @RequestParam(required = false) String from,
                                       @RequestParam(required = false) String to) {
        return odooQueryService.topCustomers(limit, from, to);
    }

    @GetMapping("/sales/top-sellers")
    public ReportResponse topSellers(@RequestParam(defaultValue = "20") int limit,
                                     @RequestParam(required = false) String from,
                                     @RequestParam(required = false) String to) {
        return odooQueryService.topSellers(limit, from, to);
    }

    @GetMapping("/sales/by-team")
    public ReportResponse salesByTeam(@RequestParam(defaultValue = "20") int limit,
                                      @RequestParam(required = false) String from,
                                      @RequestParam(required = false) String to) {
        return odooQueryService.salesByTeam(limit, from, to);
    }

    @GetMapping("/sales/orders")
    public ReportResponse salesOrders(@RequestParam(defaultValue = "20") int limit,
                                      @RequestParam(required = false) String from,
                                      @RequestParam(required = false) String to) {
        return odooQueryService.salesOrders(limit, from, to);
    }

    @GetMapping("/sales/orders/{id}/lines")
    public ReportResponse orderLines(@PathVariable long id) {
        return odooQueryService.orderLines(id);
    }

    @GetMapping("/sales/customers/{id}/orders")
    public ReportResponse customerOrders(@PathVariable long id,
                                         @RequestParam(defaultValue = "20") int limit) {
        return odooQueryService.customerOrders(id, limit);
    }

    @GetMapping("/products/search")
    public ReportResponse productsSearch(@RequestParam(required = false) String q,
                                         @RequestParam(defaultValue = "20") int limit) {
        return odooQueryService.productsSearch(q, limit);
    }

    @GetMapping("/products/low-stock")
    public ReportResponse lowStock(@RequestParam(defaultValue = "5") int limit,
                                   @RequestParam(defaultValue = "5") double threshold) {
        return odooQueryService.lowStock(limit, threshold);
    }

    @GetMapping("/products/{id}/stock")
    public ReportResponse productStock(@PathVariable long id) {
        return odooQueryService.productStock(id);
    }

    @GetMapping("/crm/pipeline")
    public ReportResponse crmPipeline() {
        return odooQueryService.crmPipeline();
    }

    @GetMapping("/crm/stages")
    public ReportResponse crmStages() {
        return odooQueryService.crmStages();
    }

    @GetMapping("/crm/users")
    public ReportResponse crmUsers() {
        return odooQueryService.crmUsers();
    }

    @GetMapping("/crm/opportunities")
    public ReportResponse crmOpportunities(@RequestParam(required = false) Long stage,
                                           @RequestParam(required = false) Long user,
                                           @RequestParam(defaultValue = "20") int limit) {
        return odooQueryService.crmOpportunities(stage, user, limit);
    }

    @GetMapping("/crm/opportunities/{id}")
    public ReportResponse crmOpportunity(@PathVariable long id) {
        return odooQueryService.crmOpportunity(id);
    }

    @GetMapping("/customers/at-risk")
    public ReportResponse customersAtRisk(@RequestParam(defaultValue = "90") int days,
                                          @RequestParam(defaultValue = "20") int limit) {
        return odooQueryService.customersAtRisk(days, limit);
    }

    @GetMapping("/compare")
    public ReportResponse compare(@RequestParam(defaultValue = "sales") String metric,
                                  @RequestParam(defaultValue = "month") String period,
                                  @RequestParam(defaultValue = "previous") String mode) {
        return odooQueryService.compare(metric, period, mode);
    }

    @GetMapping("/opportunities/dormant")
    public ReportResponse dormantOpportunities(@RequestParam(defaultValue = "30") int days,
                                               @RequestParam(defaultValue = "20") int limit) {
        return odooQueryService.dormantOpportunities(days, limit);
    }

    @GetMapping("/deliveries/late")
    public ReportResponse lateDeliveries(@RequestParam(defaultValue = "20") int limit) {
        return odooQueryService.lateDeliveries(limit);
    }
}
