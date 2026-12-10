package ma.emsi.odooassistant.config;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import ma.emsi.odooassistant.odoo.exception.OdooException;

@RestControllerAdvice
public class OdooExceptionHandler {

    @ExceptionHandler(OdooException.class)
    public ResponseEntity<Map<String, Object>> handleOdoo(OdooException ex) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", ex.getStatus().name());
        body.put("message", ex.getMessage());
        return ResponseEntity.status(ex.getStatus()).body(body);
    }
}
